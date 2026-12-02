import { describe, expect, it } from "vitest";
import { effectiveRollModifier, powerLevelRank, staminaRank, applyMajorBreakthroughReset, rankModifierParts, MAX_RANK, POWER_LEVEL_RANK_CAP } from "./rank";

describe("P1.1 canonical RankedValue", () => {
  it("half-rank +1 to rolls, not Rank/derived/PL/Stamina", () => {
    expect(effectiveRollModifier({ rank: 2, half: true })).toBe(3); // 2½ +1
    expect(effectiveRollModifier({ rank: 2, half: false })).toBe(2);
    expect(powerLevelRank({ rank: 2, half: true })).toBe(2); // half not in PL
    expect(staminaRank({ rank: 2, half: true })).toBe(2); // half not in Stamina
  });
  it("Overflow above Rank 7: +1/roll, PL cap 7, full Stamina, reset-first", () => {
    expect(MAX_RANK).toBe(7); expect(POWER_LEVEL_RANK_CAP).toBe(7);
    expect(effectiveRollModifier({ rank: 7, half: false, overflow: 2 })).toBe(9);
    expect(powerLevelRank({ rank: 9, half: false, overflow: 2 })).toBe(7);
    expect(staminaRank({ rank: 7, half: false, overflow: 2 })).toBe(9);
    expect(rankModifierParts({ rank: 7, half: false, overflow: 1 }).total).toBe(8);
  });
  it("major breakthrough reset: -1, Overflow spent first", () => {
    expect(applyMajorBreakthroughReset({ rank: 7, half: false, overflow: 1 })).toMatchObject({ rank: 7, overflow: 0 });
    expect(applyMajorBreakthroughReset({ rank: 5, half: false, overflow: 0 })).toMatchObject({ rank: 4 });
  });
});
