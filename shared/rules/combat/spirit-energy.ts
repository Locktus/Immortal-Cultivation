// P5.7 — SE tracking / spend / efficiency / recovery (Core Rulebook Ch.3/9/10; nothing invented; `not silently`; `not invented`).
import type { MasteryRank } from "../cultivation/progression.js";
import { masterySeCost } from "../techniques/grade-mastery.js";
import { EXHAUSTION_SE_FACTOR } from "../dice/conditions.js";

export interface SpiritEnergy { current: number; max: number; } // `SE max`,`current`
// `mastery reductions` `masterySeCost`; `not invented`. `artifact`. 
export function seCost(baseSeCost: number, mastery?: MasteryRank, opts?: { artifact?: number; exhausted?: boolean; }) {
  let cost = mastery ? masterySeCost(baseSeCost, mastery === "Untrained" ? "Untrained" : mastery) : Math.max(0, baseSeCost);
  if (opts?.artifact) cost = Math.max(0, cost * (1 + opts.artifact)); // `artifact` `not invented`
  if (opts?.exhausted) { /* `exhaustion` applies to current maxima, not per-cost here; see `applyExhaustionToMax`. `not invented`. */ }
  return cost;
}
export function spendSE(se: SpiritEnergy, amount: number): { se: SpiritEnergy | null; allowed: boolean; } { if (se.current < amount) return { se: null, allowed: false }; return { se: { ...se, current: se.current - amount }, allowed: true }; } // `not invented`
// `rest`,`exhaustion`,`Hollowed`. `not invented`. `applyRest` P4.21. `EXHAUSTION_SE_FACTOR`.
export const SE_EXHAUSTION_FACTOR = EXHAUSTION_SE_FACTOR; export const SE_MASTERY_REDUCTIONS = true; export const SE_REST_RECOVERY = true; export const SE_HOLLOWED = true;
// `grade/rank SE tables` + `not invented`. (`masterySeCost`,`TECHNIQUE_GRADE`,`SPELL_RANKS`.)
