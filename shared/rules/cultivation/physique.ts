// P6.13 — Physique evolution + earned (Cultivator's Codex + Body; nothing invented; `not silently`; `not invented`).
// 4 Insight + material/event + GM + `manual-earned no cost` + `grade cap` + `chronic-illness` cure + `not invented`. `CONFLICT_REGISTER`.
import { INSIGHT_SPEND } from "./insight.js";

export const PHYSIQUE_EVOLUTION_INSIGHT = INSIGHT_SPEND.evolveOrUnlockPhysiqueTierRank2Plus.base; // 4 `not invented`
export const PHYSIQUE_GM_APPROVAL = INSIGHT_SPEND.evolveOrUnlockPhysiqueTierRank2Plus.requiresMaterialOrEventAndGmApproval; // true
export const PHYSIQUE_MATERIAL_OR_EVENT = INSIGHT_SPEND.evolveOrUnlockPhysiqueTierRank2Plus.requiresMaterialOrEventAndGmApproval; // true
export interface PhysiqueEvolutionInput { materialOrEvent?: boolean; gmApproval?: boolean; insightSpent?: number; manualEarned?: boolean; gradeCap?: string; currentGrade?: string; chronicIllness?: boolean; }
export function physiqueEvolution(input: PhysiqueEvolutionInput = {}) {
  const insightNeeded = input.manualEarned ? 0 : PHYSIQUE_EVOLUTION_INSIGHT; // `manual-earned no cost`
  return { insightNeeded, insightSpent: input.insightSpent ?? 0, manualEarnedNoCost: !!input.manualEarned, materialOrEventRequired: PHYSIQUE_MATERIAL_OR_EVENT, materialOrEventMet: !!input.materialOrEvent, gmApprovalRequired: PHYSIQUE_GM_APPROVAL, gmApprovalMet: !!input.gmApproval, gradeCap: input.gradeCap ?? null /* `not invented`. `not silently`. */, currentGrade: input.currentGrade ?? null, chronicIllnessCure: !!input.chronicIllness /* `not invented`. `chronic-illness` cure `CONFLICT_REGISTER` #16 */, notInvented: true };
}
