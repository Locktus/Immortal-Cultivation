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
