// P1.1 — Canonical rank model (Core Rulebook Ch.4 "Ranks", "Half-Ranks", "Overflow"; Body Manual Part II).
// No invented mechanics. Rank integer 1..7; ½ marker +1 to rolls, no Rank/derived change; two half-ranks from
// different sources combine to +1 Rank; same source never stacks; negative half-rank lowers Rank integer by 1
// and leaves a ½; Overflow (Rank>7): cap PL at 7 but +1 to rolls per extra Rank & full count for Stamina;
// breakthrough −1 applied to uncapped Rank, Overflow spent first (applied when breakthrough exists; see P4/P7).

export const MIN_RANK = 1;
export const MAX_RANK = 7;
export const POWER_LEVEL_RANK_CAP = 7; // Rank 7 ceiling for Power Level

export interface RankedValue {
  /** Whole-number Rank integer (>=1); for a negative half-rank this is already lowered by 1. */
  rank: number;
  /** ½ marker (½↑). +1 to rolls using it; does not raise `rank`; does not affect PL/derived/Stamina. */
  half: boolean;
  /** Rank above 7 (Overflow). Does NOT raise PL (capped 7); +1 to rolls per rank; counts for Stamina; −1 first at breakthrough. */
  overflow?: number;
}

export type CoreAttribute = "strength" | "agility" | "willpower";
export const CORE_ATTRIBUTES: readonly CoreAttribute[] = ["strength", "agility", "willpower"] as const;

function clampRankInteger(rank: number) {
  return Math.max(MIN_RANK, Math.floor(Number.isFinite(rank) ? rank : MIN_RANK));
}

/** Normalize a numeric stat (e.g. 2, 2.5, 1.5, 3.5, 0.5→clamped) into a `RankedValue`. */
export function rankedValueFromNumber(value: number): RankedValue {
  const v = Number.isFinite(value) ? value : MIN_RANK;
  // floor for integer + half flag; a `.5` is a half-rank. Two half-ranks combine handled separately.
  const half = Math.abs(v - Math.floor(v)) >= 0.5 - 1e-9 && Math.abs(v - Math.floor(v)) < 0.5 + 1e-9 ? true : (v - Math.floor(v)) === 0.5;
  const floor = Math.floor(v + 1e-9);
  // negative half-rank: lower integer by one, leave half (e.g. 1.5 from rank2−½); clamp to MIN_RANK.
  return { rank: clampRankInteger(floor), half: Boolean(half), overflow: 0 };
}

/** Combine `value` rank + numeric `delta` (e.g. +½/−½/+1/−1), honoring half-rank combine + Overflow. */
export function applyRankDelta(current: number, delta: number): number {
  return Math.max(0, current + delta);
}

/** Combine two half-ranks from different sources into a full Rank. Same-source half-ranks never stack (caller enforces). */
export function combineHalfRanks(a: number, b: number): number {
  return a + b;
}

/** Normalize a numeric stat into `{rank, half, overflow}`. e.g. 5.5→{5,½}, 8→{7,overflow1}, 1.5→{1,½}. */
export function normalizeRankedValue(value: number, baseRank?: number): RankedValue {
  const base = clampRankInteger(baseRank ?? MIN_RANK);
  const total = (Number.isFinite(value) ? value : 0);
  const half = total - Math.floor(total) === 0.5;
  const whole = Math.floor(total);
  if (whole >= POWER_LEVEL_RANK_CAP) {
    return { rank: POWER_LEVEL_RANK_CAP, half: half || total - POWER_LEVEL_RANK_CAP >= 0.5, overflow: Math.max(0, whole - POWER_LEVEL_RANK_CAP) };
  }
  return { rank: clampRankInteger(whole || base), half, overflow: 0 };
}

export interface RankModifierParts {
  rank: number;
  halfRank: number; // +1 if ½ marker
  overflow: number; // +1 per Overflow rank (rolls only; not PL)
  total: number;
}

/** Core Roll modifier contribution from a `RankedValue`. */
export function rankModifierParts(value: RankedValue): RankModifierParts {
  const rank = clampRankInteger(value.rank);
  const halfRank = value.half ? 1 : 0;
  const overflow = Math.max(0, Math.floor(value.overflow ?? 0));
  return { rank, halfRank, overflow, total: rank + halfRank + overflow };
}

/** Effective Core Roll modifier from a `RankedValue`. */
export function effectiveRollModifier(value: RankedValue): number {
  return rankModifierParts(value).total;
}

/** Rank integer used for derived values (no half; no Overflow; cap not applied here). */
export function rankIntegerForDerived(value: RankedValue): number {
  return clampRankInteger(value.rank);
}

/** Rank used for Power Level Base PL: `min(rank, 7)`; Overflow does NOT raise PL. */
export function powerLevelRank(value: RankedValue): number {
  return Math.min(POWER_LEVEL_RANK_CAP, clampRankInteger(value.rank));
}

/** Rank used for Stamina/Soul/Stamina-pool math: full integer + Overflow; no cap. */
export function staminaRank(value: RankedValue): number {
  return clampRankInteger(value.rank) + Math.max(0, Math.floor(value.overflow ?? 0));
}

/** Major-breakthrough stat reset (Core Ch.6/7; Body): −1 to every stat; Overflow spent first; called when breakthrough exists. */
export function applyMajorBreakthroughReset(value: RankedValue): RankedValue {
  const overflow = Math.max(0, Math.floor(value.overflow ?? 0));
  if (overflow > 0) return { ...value, overflow: overflow - 1 };
  return { ...value, rank: clampRankInteger(value.rank - 1), half: value.half, overflow: 0 };
}
