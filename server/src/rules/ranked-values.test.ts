import { describe, expect, it } from "vitest";
import {
  applyMajorBreakthrough,
  effectiveRollModifier,
  powerLevelRank,
  rankedValueFromNumber,
  rankedValueToNumber,
  staminaRank
} from "./ranked-values.js";

describe("RankedValue overflow rules", () => {
  it("keeps overflow out of Power Level but adds it to rolls and Strength Stamina", () => {
    const strength = rankedValueFromNumber(9.5);

    expect(strength).toEqual({ rank: 7, half: true, overflow: 2 });
    expect(effectiveRollModifier(strength)).toBe(10);
    expect(powerLevelRank(strength)).toBe(7);
    expect(staminaRank(strength)).toBe(9);
  });

  it("spends overflow before reducing the base Rank at a major breakthrough", () => {
    expect(applyMajorBreakthrough(rankedValueFromNumber(9.5))).toEqual({ rank: 7, half: true, overflow: 1 });
    expect(rankedValueToNumber(applyMajorBreakthrough(rankedValueFromNumber(7)))).toBe(6);
  });
});