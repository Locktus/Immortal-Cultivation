import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { MemoryAuthRepositories } from "../auth/memory-repositories.js";
import { MemoryCharacterRepositories } from "./memory-repositories.js";

async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
  return agent;
}

// docs/WireFrame/UI_Implementation.md — extensible character data must persist WITHOUT schema migration.
describe("extensible character sheet persistence", () => {
  it("persists custom sheet sections/fields, techniques, equipment slots, inventory, history + unknown keys", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "sheet@example.com", "Sheet");

    const created = await agent.post("/api/characters").send({ name: "Test Hero", characterData: {} });
    expect(created.status).toBe(201);
    const id = created.body.character.id as string;

    const sheet = {
      sections: [{ id: "s1", name: "My Custom Section", order: 0, fields: [{ id: "f1", name: "Luck", fieldType: "number", value: 7, source: "manual", order: 0, myCustomMeta: "ok" }] }],
      resources: [{ id: "r1", name: "Qi Pool", current: 3, max: 10, order: 0 }],
      techniques: [{ id: "t1", name: "Flying Sword", order: 0, properties: [{ id: "p1", name: "Range", fieldType: "text", value: "10m", source: "manual", order: 0 }], customProp: true }],
      techniqueCategories: [{ id: "c1", name: "Sword Arts" }],
      equipmentSlots: [{ id: "sl1", name: "Third Hand", order: 0 }],
      inventory: [{ id: "i1", name: "Spirit Sword", quantity: 1, order: 0, properties: [], equippedSlotIds: ["sl1"], customItemProp: 42 }],
      itemCategories: [{ id: "ic1", name: "Spiritual Objects" }],
      history: [{ id: "h1", title: "Met master", date: "2026-01-01T00:00:00.000Z", source: "manual", order: 0 }],
      totallyCustomSheetKey: { anything: true }
    };

    const patched = await agent.patch(`/api/characters/${id}`).send({
      characterData: { sheet, myUnknownTopLevelKey: "preserved" }
    });
    expect(patched.status).toBe(200);

    const fetched = await agent.get(`/api/characters/${id}`);
    expect(fetched.status).toBe(200);
    const data = fetched.body.character.characterData;
    expect(data.myUnknownTopLevelKey).toBe("preserved");
    expect(data.sheet.sections[0].name).toBe("My Custom Section");
    expect(data.sheet.sections[0].fields[0].name).toBe("Luck");
    expect(data.sheet.sections[0].fields[0].value).toBe(7);
    expect(data.sheet.sections[0].fields[0].myCustomMeta).toBe("ok");
    expect(data.sheet.techniques[0].name).toBe("Flying Sword");
    expect(data.sheet.techniques[0].customProp).toBe(true);
    expect(data.sheet.equipmentSlots[0].name).toBe("Third Hand");
    expect(data.sheet.inventory[0].equippedSlotIds).toEqual(["sl1"]);
    expect(data.sheet.inventory[0].customItemProp).toBe(42);
    expect(data.sheet.history[0].title).toBe("Met master");
    expect(data.sheet.totallyCustomSheetKey).toEqual({ anything: true });

    // history: automatic events recorded + readable; not silently rewritten
    const history = await agent.get(`/api/characters/${id}/history`);
    expect(history.status).toBe(200);
    const types = (history.body.history as Array<{ eventType: string }>).map((h) => h.eventType);
    expect(types).toContain("CREATED");
    expect(types).toContain("UPDATED");
  });

  it("records granular automatic events (technique learned, item acquired/equipped, attribute changed, cultivation changed)", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "sheet3@example.com", "Sheet3");
    const created = await agent.post("/api/characters").send({ name: "Hero", characterData: {} });
    const id = created.body.character.id as string;

    await agent.patch(`/api/characters/${id}`).send({
      characterData: {
        sheet: {
          sections: [{ id: "s1", name: "Stats", order: 0, fields: [{ id: "f1", name: "Luck", fieldType: "number", value: 3, source: "manual", order: 0 }] }],
          techniques: [{ id: "t1", name: "Flying Sword", order: 0, properties: [] }],
          equipmentSlots: [{ id: "sl1", name: "Hand", order: 0 }],
          inventory: [{ id: "i1", name: "Sword", quantity: 1, order: 0, properties: [], equippedSlotIds: ["sl1"] }]
        },
        progression: { xp: 10 }
      }
    });

    const history = await agent.get(`/api/characters/${id}/history`);
    const types = (history.body.history as Array<{ eventType: string }>).map((h) => h.eventType);
    expect(types).toContain("TECHNIQUE_LEARNED");
    expect(types).toContain("ITEM_ACQUIRED");
    expect(types).toContain("ITEM_EQUIPPED");
    expect(types).toContain("ATTRIBUTE_CHANGED");
    expect(types).toContain("CULTIVATION_CHANGED");
    expect(types).toContain("UPDATED");
  });

  it("pre-generates the default equipment slots at character creation", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "slots@example.com", "Slots");

    const created = await agent.post("/api/characters").send({ name: "Slots Hero", characterData: {} });
    expect(created.status).toBe(201);
    const slots = created.body.character.characterData.sheet.equipmentSlots as Array<{ id: string; name: string; order: number }>;
    expect(slots.map((s) => s.name)).toEqual(["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"]);
    expect(slots.map((s) => s.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(new Set(slots.map((s) => s.id)).size).toBe(9);

    // Fresh IDs per character, and explicit slots at creation are respected.
    const second = await agent.post("/api/characters").send({ name: "Second", characterData: {} });
    const secondIds = (second.body.character.characterData.sheet.equipmentSlots as Array<{ id: string }>).map((s) => s.id);
    expect(secondIds.some((id) => slots.some((s) => s.id === id))).toBe(false);

    const custom = await agent.post("/api/characters").send({ name: "Custom", characterData: { sheet: { equipmentSlots: [{ id: "only", name: "Ring", order: 0 }] } } });
    expect(custom.body.character.characterData.sheet.equipmentSlots.map((s: { name: string }) => s.name)).toEqual(["Ring"]);
  });

  it("still validates known fields even with passthrough", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "sheet2@example.com", "Sheet2");
    const created = await agent.post("/api/characters").send({ name: "X", characterData: {} });
    const id = created.body.character.id as string;
    const bad = await agent.patch(`/api/characters/${id}`).send({ characterData: { progression: { xp: -5 } } });
    expect(bad.status).toBe(400);
  });
});
