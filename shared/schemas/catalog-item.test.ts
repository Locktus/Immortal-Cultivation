import { describe, expect, it } from "vitest";
import { CatalogItemSchema } from "./catalog-item";

describe("P1.11 CatalogItem schema", () => {
  it("validates a cultivation technique with grade/element/base/flat/SE/stageGifts/claims/provenance", () => {
    const r = CatalogItemSchema.safeParse({
      id: "nine-heavens-thunder", kind: "cultivation-technique", name: "Nine Heavens Thunder Technique",
      grade: "Earth", element: "Lightning", baseRate: 7, combatBonus: 5, realmCeiling: "Soul Palace Peak",
      requirements: ["lightning affinity"], claims: [{ id: "nine-bolts", text: "nine bolts", effects: [{ kind: "PL", value: 5 }] }],
      stageGifts: [{ realm: "Qi Gathering", path: "...", gift: "Warning Bolt", passive: false, seCostRange: [1, 2] }],
      provenance: "RULE_EXTRACTED", source: "The Pavilion"
    });
    expect(r.success).toBe(true);
    if (r.success) { expect(r.data.grade).toBe("Earth"); expect(r.data.provenance).toBe("RULE_EXTRACTED"); expect(r.data.claims[0].effects[0].kind).toBe("PL"); }
  });
  it("body manual + NPC + horde kinds; unresolved defaults", () => {
    expect(CatalogItemSchema.safeParse({ id: "ox-hide", kind: "body-manual", name: "Ox-Hide Tempering Method", grade: "Mortal", routine: "...", requiredEffect: "...", gift: "+3 Stamina", provenance: "RULE_EXTRACTED" }).success).toBe(true);
    expect(CatalogItemSchema.safeParse({ id: "x", kind: "horde", name: "Plains Stampede" }).success).toBe(true);
    expect(CatalogItemSchema.parse({ id: "x", kind: "spell", name: "Spirit Bolt", spellRank: 1 }).provenance).toBe("UNRESOLVED");
  });
});
