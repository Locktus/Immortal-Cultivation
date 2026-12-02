import { randomInt } from "node:crypto";

export type CoreRollCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";

// Core Rulebook Ch.2 & Ch.12: named Advantage/Pressure sources never stack; Advantage + Pressure cancel.
export interface RollConditionInput {
  condition?: CoreRollCondition;
  advantageSources?: string[];
  pressureSources?: string[];
}

export interface ResolvedRollCondition {
  condition: CoreRollCondition;
  cancelled: boolean;
  advantageSources: string[];
  pressureSources: string[];
  advantageCount: number;
  pressureCount: number;
}

export function resolveRollCondition(input: RollConditionInput): ResolvedRollCondition {
  const advantageSources = [...(input.advantageSources ?? [])];
  const pressureSources = [...(input.pressureSources ?? [])];
  const advantageCount = (input.condition === "ADVANTAGE" ? 1 : 0) + advantageSources.length;
  const pressureCount = (input.condition === "PRESSURE" ? 1 : 0) + pressureSources.length;
  const cancelled = advantageCount > 0 && pressureCount > 0;
  const condition: CoreRollCondition = cancelled
    ? "NORMAL"
    : advantageCount > 0
      ? "ADVANTAGE"
      : pressureCount > 0
        ? "PRESSURE"
        : "NORMAL";
  return { condition, cancelled, advantageSources, pressureSources, advantageCount, pressureCount };
}

export interface CoreRollInput {
  statRank: number;
  statOverflow?: number;
  statHalfRank: boolean;
  realmBonus: number;
  talentBonus: number;
  talentHalfRank?: boolean;
  otherModifier: number;
  difficultyNumber: number;
  condition: CoreRollCondition;
  advantageSources?: string[];
  pressureSources?: string[];
  description?: string;
}

export type CombatCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";
export type RealmAdvantageSide = "NONE" | "ATTACKER" | "DEFENDER";

export interface PowerLevelSideInput {
  name: string;
  statRank: number;
  statOverflow?: number;
  realmBonus: number;
  percentageBonuses: Array<{ source: string; percent: number }>;
  multipliers: Array<{ source: string; multiplier: number }>;
  flatModifier: number;
  attackSpeedRank: number;
  damageRank: number;
  condition: CombatCondition;
  advantageSources?: string[];
  pressureSources?: string[];
}

export interface PowerLevelClashInput {
  attacker: PowerLevelSideInput;
  defender: PowerLevelSideInput;
  realmAdvantageSide: RealmAdvantageSide;
  realmGap: number;
}

export type PowerLevelSeverity = "NARROW VICTORY" | "DECISIVE VICTORY" | "CRUSHING VICTORY" | "OVERWHELMING";

export type PowerLevelOutcome =
  | { winner: "DRAW"; marginPercent: 0; severity: "DRAW"; complication: true; requiresGmRuling: false }
  | { winner: "ATTACKER" | "DEFENDER"; marginPercent: number; severity: PowerLevelSeverity; complication: false; requiresGmRuling: false }
  | { winner: "ATTACKER" | "DEFENDER"; marginPercent: null; severity: "UNRESOLVED"; complication: false; requiresGmRuling: true };

export interface ContestedCoreRollOutcome {
  winner: "ATTACKER" | "DEFENDER";
  tie: boolean;
  tieBreak: "TOTAL" | "HIGHER_REALM" | "DEFENDER_SAME_REALM";
}

const DICE_LADDER = ["2d20 keep lower", "1d20", "2d20 keep higher", "2d20 add"] as const;

function rollAtDiceStep(step: number) {
  const clampedStep = Math.min(3, Math.max(0, step));
  const dice = clampedStep === 1
    ? [randomInt(1, 21)]
    : [randomInt(1, 21), randomInt(1, 21)];
  const total = clampedStep === 0
    ? Math.min(...dice)
    : clampedStep === 1
      ? dice[0]
      : clampedStep === 2
        ? Math.max(...dice)
        : dice.reduce((sum, value) => sum + value, 0);
  return { dice, total, diceStep: clampedStep, diceMode: DICE_LADDER[clampedStep] };
}

function conditionShift(condition: CombatCondition) {
  return condition === "ADVANTAGE" ? 1 : condition === "PRESSURE" ? -1 : 0;
}

function speedDiceSteps(attackerSpeed: number, defenderSpeed: number) {
  const difference = attackerSpeed - defenderSpeed;
  const gap = Math.abs(difference);
  const fastStep = gap >= 2 ? 3 : gap === 1 ? 2 : 1;
  const slowStep = gap >= 3 ? 0 : 1;
  if (difference > 0) return { attacker: fastStep, defender: slowStep };
  if (difference < 0) return { attacker: slowStep, defender: fastStep };
  return { attacker: 1, defender: 1 };
}

function rollSide(input: PowerLevelSideInput, diceStep: number, realmSuppressionFactor: number) {
  const basePowerLevel = Math.min(7, input.statRank) * input.realmBonus;
  const percentageTotal = input.percentageBonuses.reduce((sum, bonus) => sum + bonus.percent, 0);
  const multiplicativeFactor = input.multipliers.reduce((product, modifier) => product * modifier.multiplier, 1);
  const combinedMultiplier = (1 + percentageTotal / 100) * multiplicativeFactor * realmSuppressionFactor;
  const resolvedCondition = resolveRollCondition(input);
  const rolled = rollAtDiceStep(diceStep + conditionShift(resolvedCondition.condition));
  const finalPowerLevel = basePowerLevel * combinedMultiplier + input.flatModifier + rolled.total;
  return {
    name: input.name,
    statRank: input.statRank,
    statOverflow: input.statOverflow ?? 0,
    basePowerLevel,
    percentageBonuses: input.percentageBonuses,
    percentageTotal,
    multipliers: input.multipliers,
    multiplicativeFactor,
    realmSuppressionFactor,
    combinedMultiplier,
    flatModifier: input.flatModifier,
    dice: rolled.dice,
    diceMode: rolled.diceMode,
    diceTotal: rolled.total,
    finalPowerLevel,
    damageRank: input.damageRank,
    condition: resolvedCondition.condition,
    conditionCancelled: resolvedCondition.cancelled,
    advantageSources: resolvedCondition.advantageSources,
    pressureSources: resolvedCondition.pressureSources,
    advantageCount: resolvedCondition.advantageCount,
    pressureCount: resolvedCondition.pressureCount
  };
}

export function resolveContestedCoreRoll(attackerTotal: number, defenderTotal: number, attackerRealmBonus: number, defenderRealmBonus: number): ContestedCoreRollOutcome {
  if (attackerTotal > defenderTotal) return { winner: "ATTACKER", tie: false, tieBreak: "TOTAL" };
  if (defenderTotal > attackerTotal) return { winner: "DEFENDER", tie: false, tieBreak: "TOTAL" };
  if (attackerRealmBonus > defenderRealmBonus) return { winner: "ATTACKER", tie: true, tieBreak: "HIGHER_REALM" };
  if (defenderRealmBonus > attackerRealmBonus) return { winner: "DEFENDER", tie: true, tieBreak: "HIGHER_REALM" };
  return { winner: "DEFENDER", tie: true, tieBreak: "DEFENDER_SAME_REALM" };
}

export function resolvePowerLevelOutcome(attackerPowerLevel: number, defenderPowerLevel: number): PowerLevelOutcome {
  if (attackerPowerLevel === defenderPowerLevel) {
    return { winner: "DRAW", marginPercent: 0, severity: "DRAW", complication: true, requiresGmRuling: false };
  }

  const winner = attackerPowerLevel > defenderPowerLevel ? "ATTACKER" : "DEFENDER";
  const loserPowerLevel = winner === "ATTACKER" ? defenderPowerLevel : attackerPowerLevel;
  const winnerPowerLevel = winner === "ATTACKER" ? attackerPowerLevel : defenderPowerLevel;
  if (loserPowerLevel <= 0) {
    return { winner, marginPercent: null, severity: "UNRESOLVED", complication: false, requiresGmRuling: true };
  }

  const marginPercent = (winnerPowerLevel - loserPowerLevel) / loserPowerLevel * 100;
  const severity: PowerLevelSeverity = marginPercent <= 10
    ? "NARROW VICTORY"
    : marginPercent <= 30
      ? "DECISIVE VICTORY"
      : marginPercent <= 60
        ? "CRUSHING VICTORY"
        : "OVERWHELMING";
  return { winner, marginPercent, severity, complication: false, requiresGmRuling: false };
}

export function rollPowerLevelClash(input: PowerLevelClashInput) {
  const attackerSpeed = input.attacker.attackSpeedRank + (input.realmAdvantageSide === "ATTACKER" ? input.realmGap * 2 : 0);
  const defenderSpeed = input.defender.attackSpeedRank + (input.realmAdvantageSide === "DEFENDER" ? input.realmGap * 2 : 0);
  const diceSteps = speedDiceSteps(attackerSpeed, defenderSpeed);
  const suppressionFactor = input.realmGap === 1 ? 0.7 : input.realmGap === 2 ? 0.5 : 1;
  const attackerSuppression = input.realmAdvantageSide === "DEFENDER" ? suppressionFactor : 1;
  const defenderSuppression = input.realmAdvantageSide === "ATTACKER" ? suppressionFactor : 1;
  const attacker = rollSide(input.attacker, diceSteps.attacker, attackerSuppression);
  const defender = rollSide(input.defender, diceSteps.defender, defenderSuppression);

  const outcome = resolvePowerLevelOutcome(attacker.finalPowerLevel, defender.finalPowerLevel);
  if (outcome.winner === "DRAW" || outcome.severity === "UNRESOLVED") {
    return { attacker, defender, ...outcome, damage: null };
  }

  const winner = outcome.winner === "ATTACKER" ? attacker : defender;
  const damageDice = outcome.severity === "NARROW VICTORY"
    ? { count: 1, sides: 6 }
    : outcome.severity === "DECISIVE VICTORY"
      ? { count: 2, sides: 8 }
      : outcome.severity === "CRUSHING VICTORY"
        ? { count: 3, sides: 10 }
        : { count: 4, sides: 12 };
  const damageRolls = Array.from({ length: damageDice.count }, () => randomInt(1, damageDice.sides + 1));

  return {
    attacker,
    defender,
    ...outcome,
    damage: {
      target: outcome.winner === "ATTACKER" ? "DEFENDER" as const : "ATTACKER" as const,
      dice: damageRolls,
      damageRank: winner.damageRank,
      total: damageRolls.reduce((sum, value) => sum + value, 0) + winner.damageRank
    }
  };
}

export function rollCore(input: CoreRollInput) {
  // Core Rulebook Ch.2: Advantage + Pressure cancel; sources never stack.
  const resolvedCondition = resolveRollCondition(input);
  const condition = resolvedCondition.condition;
  const dice = condition === "NORMAL"
    ? [randomInt(1, 21)]
    : [randomInt(1, 21), randomInt(1, 21)];
  const keptDie = condition === "ADVANTAGE"
    ? Math.max(...dice)
    : condition === "PRESSURE"
      ? Math.min(...dice)
      : dice[0];
  const modifier = input.statRank + (input.statOverflow ?? 0) + (input.statHalfRank ? 1 : 0) + input.realmBonus + input.talentBonus + (input.talentHalfRank ? 1 : 0) + input.otherModifier;
  const total = keptDie + modifier;
  const margin = total - input.difficultyNumber;
  const degree = margin < 0
    ? margin <= -5 ? "COMPLICATION" : "SIMPLE_FAILURE"
    : margin === 0
      ? "NARROW_SUCCESS"
      : margin <= 4
        ? "CLEAN_SUCCESS"
        : margin <= 9
          ? "STRONG_SUCCESS"
          : "EXCEPTIONAL";
  return {
    dice, keptDie, modifier, total, difficultyNumber: input.difficultyNumber, margin, degree,
    condition,
    conditionCancelled: resolvedCondition.cancelled,
    advantageSources: resolvedCondition.advantageSources,
    pressureSources: resolvedCondition.pressureSources,
    advantageCount: resolvedCondition.advantageCount,
    pressureCount: resolvedCondition.pressureCount
  };
}
