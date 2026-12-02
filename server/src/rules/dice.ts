import { randomInt } from "node:crypto";

export type CoreRollCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";

export interface CoreRollInput {
  statRank: number;
  statHalfRank: boolean;
  realmBonus: number;
  talentBonus: number;
  otherModifier: number;
  difficultyNumber: number;
  condition: CoreRollCondition;
  description?: string;
}

export type CombatCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";
export type RealmAdvantageSide = "NONE" | "ATTACKER" | "DEFENDER";

export interface PowerLevelSideInput {
  name: string;
  statRank: number;
  realmBonus: number;
  percentageBonus: number;
  multipliers: number[];
  flatModifier: number;
  attackSpeedRank: number;
  damageRank: number;
  condition: CombatCondition;
}

export interface PowerLevelClashInput {
  attacker: PowerLevelSideInput;
  defender: PowerLevelSideInput;
  realmAdvantageSide: RealmAdvantageSide;
  realmGap: number;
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
  const basePowerLevel = input.statRank * input.realmBonus;
  const combinedMultiplier = (1 + input.percentageBonus / 100) * input.multipliers.reduce((product, multiplier) => product * multiplier, 1) * realmSuppressionFactor;
  const rolled = rollAtDiceStep(diceStep + conditionShift(input.condition));
  const finalPowerLevel = basePowerLevel * combinedMultiplier + input.flatModifier + rolled.total;
  return {
    name: input.name,
    basePowerLevel,
    percentageBonus: input.percentageBonus,
    multipliers: input.multipliers,
    realmSuppressionFactor,
    combinedMultiplier,
    flatModifier: input.flatModifier,
    dice: rolled.dice,
    diceMode: rolled.diceMode,
    diceTotal: rolled.total,
    finalPowerLevel,
    damageRank: input.damageRank
  };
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

  if (attacker.finalPowerLevel === defender.finalPowerLevel) {
    return { attacker, defender, winner: "DRAW" as const, marginPercent: 0, severity: "DRAW" as const };
  }

  const attackerWon = attacker.finalPowerLevel > defender.finalPowerLevel;
  const winner = attackerWon ? attacker : defender;
  const loser = attackerWon ? defender : attacker;
  const marginPercent = (winner.finalPowerLevel - loser.finalPowerLevel) / loser.finalPowerLevel * 100;
  const severity = marginPercent <= 10
    ? "NARROW VICTORY"
    : marginPercent <= 30
      ? "DECISIVE VICTORY"
      : marginPercent <= 60
        ? "CRUSHING VICTORY"
        : "OVERWHELMING";
  const damageDice = severity === "NARROW VICTORY"
    ? { count: 1, sides: 6 }
    : severity === "DECISIVE VICTORY"
      ? { count: 2, sides: 8 }
      : severity === "CRUSHING VICTORY"
        ? { count: 3, sides: 10 }
        : { count: 4, sides: 12 };
  const damageRolls = Array.from({ length: damageDice.count }, () => randomInt(1, damageDice.sides + 1));

  return {
    attacker,
    defender,
    winner: attackerWon ? "ATTACKER" as const : "DEFENDER" as const,
    marginPercent,
    severity,
    damage: {
      target: attackerWon ? "DEFENDER" as const : "ATTACKER" as const,
      dice: damageRolls,
      damageRank: winner.damageRank,
      total: damageRolls.reduce((sum, value) => sum + value, 0) + winner.damageRank
    }
  };
}

export function rollCore(input: CoreRollInput) {
  const dice = input.condition === "NORMAL"
    ? [randomInt(1, 21)]
    : [randomInt(1, 21), randomInt(1, 21)];
  const keptDie = input.condition === "ADVANTAGE"
    ? Math.max(...dice)
    : input.condition === "PRESSURE"
      ? Math.min(...dice)
      : dice[0];
  const modifier = input.statRank + (input.statHalfRank ? 1 : 0) + input.realmBonus + input.talentBonus + input.otherModifier;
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
  return { dice, keptDie, modifier, total, difficultyNumber: input.difficultyNumber, margin, degree };
}
