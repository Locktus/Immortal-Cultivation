export interface RankedValue {
  rank: number;
  half: boolean;
  overflow: number;
}

export function rankedValueFromNumber(value: number): RankedValue {
  if (!Number.isFinite(value)) throw new Error("Ranked value must be finite.");
  const wholeRank = Math.floor(value);
  const overflow = Math.max(0, wholeRank - 7);
  return {
    rank: wholeRank - overflow,
    half: value - wholeRank >= 0.5,
    overflow
  };
}

export function rankedValueToNumber(value: RankedValue) {
  return value.rank + value.overflow + (value.half ? 0.5 : 0);
}

export function effectiveRollModifier(value: RankedValue) {
  return value.rank + value.overflow + (value.half ? 1 : 0);
}

export function powerLevelRank(value: RankedValue) {
  return Math.min(7, value.rank);
}

export function staminaRank(value: RankedValue) {
  return value.rank + value.overflow;
}

export function applyMajorBreakthrough(value: RankedValue): RankedValue {
  return rankedValueFromNumber(rankedValueToNumber(value) - 1);
}