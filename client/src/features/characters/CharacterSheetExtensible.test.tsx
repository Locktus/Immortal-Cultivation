// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterSheet } from "./CharacterSheet";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const character = { id: "c1", name: "Test Hero", characterData: {}, rulesVersion: null };

function setupFetch(patchSpy?: (body: unknown) => void, characterData: Record<string, unknown> = {}) {
  vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (url === "/api/characters/c1" && method === "GET") return Promise.resolve(jsonResponse({ character: { ...character, characterData } }));
    if (url === "/api/rules/character-creation") return Promise.resolve(jsonResponse({ ancestries: [], backgrounds: [], physiques: [] }));
    if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({
      remainingCP: 2,
      derived: {
        strength: 3, agility: 2, willpower: 4, stamina: 30, physicalDamage: 3, defense: 3,
        attackSpeed: 2, movementSpeed: 2, spiritEnergy: 24, spiritEnergyControl: 4,
        soulDefense: 4, soulStrength: 4, soulTrack: 40,
        talents: { martialArt: 2, spells: 1, movement: 0, artifactForging: 0, talisman: 0, alchemy: 0, cultivation: 3, comprehension: 0 },
        realmBonus: 1, weaponProficiency: { weaponSpecialtySteps: 2 }
      }
    }));
    if (url === "/api/characters/c1/history") return Promise.resolve(jsonResponse({ history: [{ id: "a1", eventType: "UPDATED", description: "Account change event", createdAt: "2026-01-01T00:00:00.000Z", userId: "u1" }] }));
    if (url === "/api/characters/c1" && method === "PATCH") {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      patchSpy?.(body);
      return Promise.resolve(jsonResponse({ character: { ...character, ...(body.name ? { name: body.name } : {}), characterData: body.characterData ?? character.characterData } }));
    }
    return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
  }));
}

function renderSheet() {
  render(
    <MemoryRouter initialEntries={["/characters/c1/sheet"]}>
      <Routes><Route path="/characters/:characterId/sheet" element={<CharacterSheet />} /></Routes>
    </MemoryRouter>
  );
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("extensible character sheet", () => {
  it("renders exactly four primary tabs", async () => {
    setupFetch();
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Stats", "Techniques", "Inventory", "History"]);
  });

  it("adds a custom section + custom field and persists it (no hardcoded fields)", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    // rename the new section
    const sectionName = await screen.findByLabelText("Section name");
    fireEvent.change(sectionName, { target: { value: "My Custom Section" } });
    // add a field
    fireEvent.click(screen.getByRole("button", { name: "Add statistic / custom field" }));
    const fieldName = await screen.findByLabelText("Field name");
    fireEvent.change(fieldName, { target: { value: "Luck" } });

    await waitFor(() => {
      const body = lastPatch as any;
      const sections = body?.characterData?.sheet?.sections ?? [];
      expect(sections.length).toBeGreaterThan(0);
      expect(sections.some((s) => s.name === "My Custom Section")).toBe(true);
      expect(sections.flatMap((s) => s.fields).some((f) => f.name === "Luck")).toBe(true);
    });
  });

  it("adds a technique and persists it on the Techniques tab", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "Techniques" }));
    fireEvent.click(screen.getByRole("button", { name: "Add technique" }));
    const name = await screen.findByLabelText("Technique name");
    fireEvent.change(name, { target: { value: "Flying Sword" } });

    await waitFor(() => {
      const body = lastPatch as any;
      expect((body?.characterData?.sheet?.techniques ?? []).some((t) => t.name === "Flying Sword")).toBe(true);
    });
  });

  it("pre-generates the default equipment slots on the Inventory tab", async () => {
    setupFetch();
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    const slotNames = (await screen.findAllByLabelText("Slot name") as HTMLInputElement[]).map((i) => i.value);
    expect(slotNames).toEqual(["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"]);
  });

  it("shows rules-derived core stats on the Stats tab and tracks manual resources in sheet metadata", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; }, { creation: { draft: { ancestryIds: [], backgroundIds: [], physiqueIds: [], path: "spirit", cultivationChoice: "Test Manual", spellChoice: "Test Spell" } } });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    // Derived base values render on the sheet; raising a stat records an adjustment over base.
    expect(await screen.findByText("Rank 3 (Average)")).toBeTruthy();
    expect(screen.getAllByText("Superior").length).toBeGreaterThan(0);
    expect(screen.queryByText("Rules-derived values (calculated)")).toBeNull();

    // +/− steps by half a rank: one click = +0.5 adjustment over base.
    fireEvent.click(screen.getByRole("button", { name: "Raise Strength" }));
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.adjustments?.strength).toBe(0.5);
      expect(body?.characterData?.sheet?.metadata?.core?.numbers?.Strength).toBeUndefined();
    });
    expect(await screen.findByText(/base Rank 3 \(Average\) · adj \+0\.5/)).toBeTruthy();

    // Two half-steps make a full rank, and combat attributes follow the effective stat.
    fireEvent.click(screen.getByRole("button", { name: "Raise Strength" }));
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.adjustments?.strength).toBe(1);
    });
    const staminaCell = screen.getByLabelText("Stamina current").closest(".core-cell") as HTMLElement;
    expect(within(staminaCell).getByText("40")).toBeTruthy();

    // Core stats cap at Rank 7 (base 3 + adjustment 4), however often raised.
    for (let i = 0; i < 10; i++) fireEvent.click(screen.getByRole("button", { name: "Raise Strength" }));
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.adjustments?.strength).toBe(4);
    });

    // Manual resource balances are tracked in sheet.metadata.core (and nothing derived is stored).
    fireEvent.click(screen.getByRole("button", { name: "Raise Spirit Stones" }));
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.numbers?.["Spirit Stones"]).toBe(1);
      expect(body?.characterData?.sheet?.metadata?.core?.adjustments?.strength).toBe(4);
    });

    // Background choices are editable on the sheet.
    fireEvent.change(screen.getByLabelText("Ancestry"), { target: { value: "Cloud Tribesman" } });
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.overrides?.ancestry).toBe("Cloud Tribesman");
    });
  });

  it("adds a manual journey entry on the History tab (bibliography & personal journey, not account history)", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "History" }));
    // Server account/change events must not be shown as the character's history.
    expect(screen.queryByText(/Account change event/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add journey entry" }));
    await waitFor(() => {
      const body = lastPatch as any;
      const entries = body?.characterData?.sheet?.history ?? [];
      expect(entries.length).toBeGreaterThan(0);
      expect(entries[0].category).toBe("Journey");
    });
  });
});

