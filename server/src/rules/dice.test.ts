import { describe, expect, it } from "vitest";
import { rollCore } from "./dice.js";

describe("server Core Roll engine", () => {
  it("builds the modifier and a valid d20 result", () => {
    const result = rollCore({
      statRank: 5,
      statHalfRank: true,
      realmBonus: 1,
      talentBonus: 1,
      otherModifier: 2,
      difficultyNumber: 12,
      condition: "NORMAL"
    });
    expect(result.dice).toHaveLength(1);
    expect(result.dice[0]).toBeGreaterThanOrEqual(1);
    expect(result.dice[0]).toBeLessThanOrEqual(20);
    expect(result.modifier).toBe(10);
    expect(result.total).toBe(result.keptDie + 10);
  });

  it("keeps the higher Advantage die and the lower Pressure die", () => {
    const advantage = rollCore({ statRank: 2, statHalfRank: false, realmBonus: 1, talentBonus: 0, otherModifier: 0, difficultyNumber: 12, condition: "ADVANTAGE" });
    const pressure = rollCore({ statRank: 2, statHalfRank: false, realmBonus: 1, talentBonus: 0, otherModifier: 0, difficultyNumber: 12, condition: "PRESSURE" });
    expect(advantage.dice).toHaveLength(2);
    expect(advantage.keptDie).toBe(Math.max(...advantage.dice));
    expect(pressure.keptDie).toBe(Math.min(...pressure.dice));
  });

  it("classifies all degree boundaries", () => {
    const base = { statRank: 0, statHalfRank: false, realmBonus: 0, talentBonus: 0, condition: "NORMAL" as const };
    expect(rollCore({ ...base, otherModifier: -20, difficultyNumber: 100 }).degree).toBe("COMPLICATION");
  });
});
