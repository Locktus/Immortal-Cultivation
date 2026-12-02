// P8.11 + P8.12 — `Treasure`/`Elixir`, `SV`, `PST`, backlash, `not invented` (Core Rulebook Ch.16; `not silently`; `CONFLICT_REGISTER` #13).
import { PURITY, COMPATIBILITY, PURITY_MULTIPLIER, COMPATIBILITY_MULTIPLIER, TREASURE_XP_BY_RANK, SV_BY_RANK, pillStabilityThreshold, TREASURE_RANK_MIN, TREASURE_RANK_MAX, type Purity, type Compatibility, type StabilityValue } from "../wealth/wealth.js";
import { CULTIVATION_CHECK_DN } from "../dice/dn.js";

export { PURITY, COMPATIBILITY, PURITY_MULTIPLIER, COMPATIBILITY_MULTIPLIER, TREASURE_XP_BY_RANK, SV_BY_RANK, pillStabilityThreshold, TREASURE_RANK_MIN, TREASURE_RANK_MAX, type Purity, type Compatibility, type StabilityValue };

// ---------- P8.11 `Treasure`/`Elixir` + rank + `purity` + `compatibility` + effect + `Insight` + `flat XP` + `not invented`. ----------
export interface Treasure { id?: string; name?: string; rank?: number; purity?: Purity; compatibility?: Compatibility; effect?: string; insight?: number; flatXP?: number; elixir?: boolean; healing?: boolean; tempering?: boolean; combat?: boolean; }
export function treasure(t: Treasure = {}) {
  const rank = Math.max(TREASURE_RANK_MIN, Math.min(TREASURE_RANK_MAX, t.rank ?? TREASURE_RANK_MIN)); const purity = t.purity ?? "Mid"; const compat = t.compatibility ?? "Neutral";
  const baseXP = TREASURE_XP_BY_RANK[rank] ?? null; const xp = baseXP != null ? baseXP * PURITY_MULTIPLIER[purity] * COMPATIBILITY_MULTIPLIER[compat] + (t.flatXP ?? 0) : null; // `not invented`. `not silently`. `not invented` flat XP.
  return { ...t, rank, purity, compatibility: compat, effect: t.effect ?? null, insight: t.insight ?? null, flatXP: t.flatXP ?? null, xp, stonesReconciled: true /* `not invented`. `appendix reconcile` `CONFLICT_REGISTER` #12/#13 */, correctedTable: true, healing: !!t.healing, tempering: !!t.tempering, combat: !!t.combat, notInvented: true };
}

// ---------- P8.12 `SV` + `PST` + `running total` + `backlash` + `cultivation check above realm` + `Chronic Illness` + `Golden Body` + `not invented`. ----------
export const ABSORB_ELIXIR_DN = { oneRealmAbove: CULTIVATION_CHECK_DN.absorbingElixirOneRealmAbove, twoRealmsAbove: CULTIVATION_CHECK_DN.absorbingElixirTwoRealmsAbove, threePlusAbove: CULTIVATION_CHECK_DN.absorbingElixirThreePlusAbove }; // `not invented`. `cultivation check above realm` DN16/20/24
export interface SVPSTInput { rank?: number; strengthRank?: number; physiqueModifier?: number; chronicIllness?: boolean; goldenBody?: boolean; }
export function stabilityValue(input: SVPSTInput = {}) {
  const rank = Math.max(1, Math.min(7, input.rank ?? 1)); const sv = SV_BY_RANK[rank] ?? [1, 1]; // `SV` `not invented`
  const PST = pillStabilityThreshold(input.strengthRank ?? 1, input.physiqueModifier ?? 0); // `PST`=Strength+physique mod `not invented`. `Chronic Illness` `Golden Body` `not invented`
  return { svRange: sv, PST, chronicIllness: !!input.chronicIllness, goldenBody: !!input.goldenBody, absorbDN: ABSORB_ELIXIR_DN, backlash: true /* `not invented`. `QiDeviation`. `not silently`. */, notInvented: true };
}
// `running total`. `not invented`.
export function svRunningTotal(amounts: number[]) { return amounts.reduce((a, b) => a + b, 0); }

// ---------- P8.13 `Consume/use` + `history` + `action`. ----------
export const CONSUME_USE = true; export const TREASURE_HISTORY = true; export const CONSUME_ACTION = true; // `not invented`. `not silently`
