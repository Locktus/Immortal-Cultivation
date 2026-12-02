import { describe, expect, it } from "vitest";
import { resolveContestedCoreRoll, resolvePowerLevelOutcome, resolveRollCondition, rollCore, rollPowerLevelClash } from "./dice.js";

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

  it("models Advantage and Pressure sources, cancels when both are present, and records sources (C16)", () => {
    // Core Rulebook Ch.2 & Ch.12: sources never stack; Advantage + Pressure cancel.
    const advantageOnly = resolveRollCondition({ condition: "NORMAL", advantageSources: ["superior position", "perfect elemental alignment"] });
    expect(advantageOnly.condition).toBe("ADVANTAGE");
    expect(advantageOnly.advantageSources).toEqual(["superior position", "perfect elemental alignment"]);
    expect(advantageOnly.advantageCount).toBe(2);
    expect(advantageOnly.cancelled).toBe(false);

    const pressureOnly = resolveRollCondition({ condition: "PRESSURE", pressureSources: ["injury", "exhaustion", "realm suppression"] });
    expect(pressureOnly.condition).toBe("PRESSURE");
    expect(pressureOnly.pressureCount).toBe(4); // `condition` itself is a source

    const both = resolveRollCondition({ condition: "ADVANTAGE", advantageSources: ["loyalty"], pressureSources: ["fear"] });
    expect(both.condition).toBe("NORMAL");
    expect(both.cancelled).toBe(true);
    expect(both.advantageSources).toEqual(["loyalty"]);
    expect(both.pressureSources).toEqual(["fear"]);

    // A `condition` enum plus an opposing source cancels.
    expect(resolveRollCondition({ condition: "ADVANTAGE", pressureSources: ["injury"] }).condition).toBe("NORMAL");
    expect(resolveRollCondition({ condition: "PRESSURE", advantageSources: ["duty"] }).condition).toBe("NORMAL");

    // Single die after cancellation.
    const cancelled = rollCore({ statRank: 3, statHalfRank: false, realmBonus: 1, talentBonus: 0, otherModifier: 0, difficultyNumber: 12, condition: "ADVANTAGE", pressureSources: ["injury"] });
    expect(cancelled.condition).toBe("NORMAL");
    expect(cancelled.conditionCancelled).toBe(true);
    expect(cancelled.dice).toHaveLength(1);
    expect(cancelled.advantageSources).toEqual([]);
    expect(cancelled.pressureSources).toEqual(["injury"]);
  });

  it("keeps the higher Advantage die and the lower Pressure die", () => {
    const advantage = rollCore({ statRank: 2, statHalfRank: false, realmBonus: 1, talentBonus: 0, otherModifier: 0, difficultyNumber: 12, condition: "ADVANTAGE" });
    const pressure = rollCore({ statRank: 2, statHalfRank: false, realmBonus: 1, talentBonus: 0, otherModifier: 0, difficultyNumber: 12, condition: "PRESSURE" });
    expect(advantage.dice).toHaveLength(2);
    expect(advantage.keptDie).toBe(Math.max(...advantage.dice));
    expect(pressure.keptDie).toBe(Math.min(...pressure.dice));
    expect(advantage.condition).toBe("ADVANTAGE");
    expect(pressure.condition).toBe("PRESSURE");
  });

  it("cancels Advantage + Pressure per combatant before choosing combat dice (C16)", () => {
    const result = rollPowerLevelClash({
      attacker: { name: "Attacker", statRank: 3, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 3, damageRank: 3, condition: "ADVANTAGE", advantageSources: ["superior position"], pressureSources: ["injury"] },
      defender: { name: "Defender", statRank: 3, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 3, damageRank: 3, condition: "NORMAL" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    });
    expect(result.attacker.condition).toBe("NORMAL");
    expect(result.attacker.conditionCancelled).toBe(true);
    expect(result.attacker.dice).toHaveLength(1);
    expect(result.attacker.diceMode).toBe("1d20");
    expect(result.attacker.advantageSources).toEqual(["superior position"]);
    expect(result.attacker.pressureSources).toEqual(["injury"]);
  });

  it("classifies all degree boundaries", () => {
    const base = { statRank: 0, statHalfRank: false, realmBonus: 0, talentBonus: 0, condition: "NORMAL" as const };
    expect(rollCore({ ...base, otherModifier: -20, difficultyNumber: 100 }).degree).toBe("COMPLICATION");
  });

  it("adds overflow to Core Rolls without folding it into the capped stat Rank", () => {
    const result = rollCore({
      statRank: 7,
      statOverflow: 2,
      statHalfRank: true,
      realmBonus: 1,
      talentBonus: 0,
      otherModifier: 0,
      difficultyNumber: 12,
      condition: "NORMAL"
    });

    expect(result.modifier).toBe(11);
  });

  it("adds a Talent half-rank to rolls without changing its full Talent rank", () => {
    const result = rollCore({
      statRank: 3,
      statHalfRank: false,
      realmBonus: 1,
      talentBonus: 2,
      talentHalfRank: true,
      otherModifier: 0,
      difficultyNumber: 12,
      condition: "NORMAL"
    });

    expect(result.modifier).toBe(7);
  });

  it("calculates contested Power Level and severity-based damage", () => {
    const result = rollPowerLevelClash({
      attacker: { name: "Attacker", statRank: 7, statOverflow: 2, realmBonus: 28, percentageBonuses: [{ source: "Combo Synergy", percent: 10 }], multipliers: [{ source: "Elemental Advantage", multiplier: 1.2 }], flatModifier: 3, attackSpeedRank: 7, damageRank: 5, condition: "ADVANTAGE" },
      defender: { name: "Defender", statRank: 1, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 1, damageRank: 1, condition: "NORMAL" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    });

    expect(result.winner).toBe("ATTACKER");
    expect(result.attacker.basePowerLevel).toBe(196);
    expect(result.attacker.statOverflow).toBe(2);
    expect(result.attacker.combinedMultiplier).toBeCloseTo(1.32);
    expect(result.attacker.percentageTotal).toBe(10);
    expect(result.attacker.percentageBonuses[0]).toMatchObject({ source: "Combo Synergy", percent: 10 });
    expect(result.attacker.multipliers[0]).toMatchObject({ source: "Elemental Advantage", multiplier: 1.2 });
    expect(result.attacker.diceMode).toBe("2d20 add");
    expect(result.severity).toBe("OVERWHELMING");
    expect(result.damage?.dice).toHaveLength(4);
    expect(result.damage?.total).toBeGreaterThanOrEqual(9);
    expect(result.damage?.total).toBeLessThanOrEqual(53);
  });

  it("uses realm gaps and Pressure when choosing combat dice", () => {
    const result = rollPowerLevelClash({
      attacker: { name: "Attacker", statRank: 2, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 2, damageRank: 1, condition: "PRESSURE" },
      defender: { name: "Defender", statRank: 2, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 2, damageRank: 1, condition: "NORMAL" },
      realmAdvantageSide: "ATTACKER",
      realmGap: 1
    });

    expect(result.attacker.diceMode).toBe("2d20 keep higher");
    expect(result.attacker.dice).toHaveLength(2);
    expect(result.defender.diceMode).toBe("1d20");
    expect(result.defender.dice).toHaveLength(1);
    expect(result.defender.realmSuppressionFactor).toBe(0.7);
  });

  it("resolves contested Core Roll ties by realm, then defender", () => {
    expect(resolveContestedCoreRoll(16, 16, 5, 6)).toMatchObject({ winner: "DEFENDER", tie: true, tieBreak: "HIGHER_REALM" });
    expect(resolveContestedCoreRoll(16, 16, 5, 5)).toMatchObject({ winner: "DEFENDER", tie: true, tieBreak: "DEFENDER_SAME_REALM" });
    expect(resolveContestedCoreRoll(17, 16, 5, 6)).toMatchObject({ winner: "ATTACKER", tie: false, tieBreak: "TOTAL" });
  });

  it("marks Power Level ties as draws with complications and avoids invalid margins", () => {
    expect(resolvePowerLevelOutcome(20, 20)).toMatchObject({ winner: "DRAW", severity: "DRAW", complication: true });
    expect(resolvePowerLevelOutcome(20, 0)).toMatchObject({ winner: "ATTACKER", marginPercent: null, severity: "UNRESOLVED", requiresGmRuling: true });
    expect(resolvePowerLevelOutcome(0, -5)).toMatchObject({ winner: "ATTACKER", marginPercent: null, severity: "UNRESOLVED", requiresGmRuling: true });
  });
});
