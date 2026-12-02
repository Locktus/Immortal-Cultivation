import { describe, expect, it } from "vitest";
import { CURRENCY_XP, CROWNS_PER_LOW, LOW_PER_MID, MID_PER_HIGH, HIGH_PER_SUPERIOR, STARTING_CROWNS, CRAFTING_DN, craftingSessionsNeeded, PURITY_MULTIPLIER, COMPATIBILITY_MULTIPLIER, pillStabilityThreshold, CRAFTING_RANK_MAX, TREASURE_XP_BY_RANK } from "./wealth";
describe("P1.6 currency + crafting + treasure", () => {
  it("currency ratios + corrected stone XP", () => { expect(CROWNS_PER_LOW).toBe(100); expect(LOW_PER_MID).toBe(10); expect(CURRENCY_XP).toMatchObject({ low:10, mid:100, high:1000, superior:10000 }); expect(STARTING_CROWNS).toBe(100); });
  it("crafting DN + rank + sessions + grade", () => { expect(CRAFTING_DN[1]).toBe(12); expect(CRAFTING_DN[8]).toBe(32); expect(CRAFTING_RANK_MAX).toBe(7); expect(craftingSessionsNeeded(2)).toBe(3); expect(craftingSessionsNeeded(7,3)).toBe(1); });
  it("purity + compatibility + SV/PST + treasure XP", () => { expect(PURITY_MULTIPLIER).toMatchObject({ Low:0.75, Mid:1, High:1.25, Perfect:1.5 }); expect(COMPATIBILITY_MULTIPLIER["Direct Conflict"]).toBe(0); expect(pillStabilityThreshold(3,1)).toBe(4); expect(TREASURE_XP_BY_RANK[7]).toBe(955300000); });
});
