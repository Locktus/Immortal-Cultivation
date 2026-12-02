import { describe, expect, it } from "vitest";
import { rollCore, rollPowerLevelClash } from "./dice.js";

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

  it("calculates contested Power Level and severity-based damage", () => {
    const result = rollPowerLevelClash({
      attacker: { name: "Attacker", statRank: 7, realmBonus: 28, percentageBonus: 10, multipliers: [1.2], flatModifier: 3, attackSpeedRank: 7, damageRank: 5, condition: "ADVANTAGE" },
      defender: { name: "Defender", statRank: 1, realmBonus: 1, percentageBonus: 0, multipliers: [1], flatModifier: 0, attackSpeedRank: 1, damageRank: 1, condition: "NORMAL" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    });

    expect(result.winner).toBe("ATTACKER");
    expect(result.attacker.basePowerLevel).toBe(196);
    expect(result.attacker.combinedMultiplier).toBeCloseTo(1.32);
    expect(result.attacker.diceMode).toBe("2d20 add");
    expect(result.severity).toBe("OVERWHELMING");
    expect(result.damage?.dice).toHaveLength(4);
    expect(result.damage?.total).toBeGreaterThanOrEqual(9);
    expect(result.damage?.total).toBeLessThanOrEqual(53);
  });

  it("uses realm gaps and Pressure when choosing combat dice", () => {
    const result = rollPowerLevelClash({
      attacker: { name: "Attacker", statRank: 2, realmBonus: 1, percentageBonus: 0, multipliers: [1], flatModifier: 0, attackSpeedRank: 2, damageRank: 1, condition: "PRESSURE" },
      defender: { name: "Defender", statRank: 2, realmBonus: 1, percentageBonus: 0, multipliers: [1], flatModifier: 0, attackSpeedRank: 2, damageRank: 1, condition: "NORMAL" },
      realmAdvantageSide: "ATTACKER",
      realmGap: 1
    });

    expect(result.attacker.diceMode).toBe("2d20 keep higher");
    expect(result.attacker.dice).toHaveLength(2);
    expect(result.defender.diceMode).toBe("1d20");
    expect(result.defender.dice).toHaveLength(1);
    expect(result.defender.realmSuppressionFactor).toBe(0.7);
  });
});
