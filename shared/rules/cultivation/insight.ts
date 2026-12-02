// P1.8 — Canonical Insight model (Core Ch.7; Appendix A; Codex; Body; nothing invented).
// `InsightCost`; `applyComprehensionDiscount`; `martialArt` NOT buyable with Insight; `cultivation` always 3.

export interface InsightCost { base: number; comprehensionDiscountable: boolean; } // † reduced by Comprehension min1

// Earning Insight (Core Ch.7 + Appendix A; not invented; caps recorded).
export const INSIGHT_EARN = {
  session: 1,
  defeatingSignificantlyStronger: [1, 2],
  defeatingFoeTwoRealmsAbove: [3, 5],
  exceptionalRollOncePerSession: 1, // exceed DN by 10+; may earn
  majorStoryMoment: 1,
  consumingRealmAppropriateElixirOrTreasure: [1, 3],
  trainingUnderMasterOrSacredGroundPerSession: 1,
  cultivatingExceptionalEnvironmentPerSession: { spiritVeinOrSectGrounds: 1, ancientSiteOrBlessedLand: 2, divineLandOrPocketRealm: 3 },
  survivingHeavenlyTribulation: [3, 5],
  narrativeBreakthroughGmDiscretion: 2,
  battleManiacCombatTechniqueUpgrade: 1, // per victory over stronger (Body Part III; +body XP)
  immortalAncestorOpportunityOncePerSession: 1, // Codex
  masterworkOrExceptionalCrafting: 1 // may earn
} as const;

// Spending Insight (Core Ch.7; † = Comprehension discount min1; `cultivation` always 3; `martialArt` NOT; not invented).
export const INSIGHT_SPEND = {
  cultivationTalentOneStep: { base: 3, comprehensionDiscountable: false },
  comprehensionWeaponOrCraftingTalentOneStep: { bases: [3, 6, 12, 20, 35], comprehensionDiscountable: true },
  learnTechniqueSpellOrArt: { bases: { Mortal: 1, Spirit: 2, Earth: 4, Heaven: 7, Saint: 12 }, comprehensionDiscountable: true, requiresManualAccessAndNarrativeJustification: true },
  advanceMasteryOneStep: { bases: [1, 2, 4, 7, 12], comprehensionDiscountable: true, requiresLearningRoll: true, failureNoCost: true, grandmasterRequiresSelfAuthorship: true },
  advanceWeaponProficiencyOneRank: { base: 2, comprehensionDiscountable: false, expertAndAboveRequireCombatExperience: true, proficientReducesLearnInsightBy1: true },
  advanceCraftingProficiencyOneRank: { base: 1, comprehensionDiscountable: false, plusSuccessfulCraftingSessions: true },
  evolveOrUnlockPhysiqueTierRank2Plus: { base: 4, comprehensionDiscountable: false, requiresMaterialOrEventAndGmApproval: true },
  deepenComprehensionOfKnownTechnique: { base: 2, comprehensionDiscountable: false, requiresGmRuling: true },
  martialArtTalentOneStep: { disallowed: true, note: "Martial Art Talent cannot be raised with Insight; only completing Bone-Refining, rare items/events, earned Physique (Body Part III); not invented" }
} as const;

// `applyComprehensionDiscount` (Core Ch.4/7): reduce † costs by Comprehension discount; min 1; `cultivation` not discounted.
export const COMPREHENSION_DISCOUNTS = [0, 1, 2, 3, 5, 6] as const;
export function applyComprehensionDiscount(baseCost: number, comprehensionStep: number): number {
  const step = Number.isFinite(comprehensionStep) ? Math.floor(comprehensionStep) : 0;
  const idx = Math.max(0, Math.min(COMPREHENSION_DISCOUNTS.length - 1, step));
  return Math.max(1, baseCost - COMPREHENSION_DISCOUNTS[idx]);
}

// P3.12 — Insight from Exceptional (Core Ch.7; `not invented`; `not silently auto-grant`; once-per-session; `may earn`).
export const INSIGHT_EXCEPTIONAL_MARGIN = 10; // EXCEPTIONAL = exceed DN by 10+
export const INSIGHT_EXCEPTIONAL_ONCE_PER_SESSION = INSIGHT_EARN.exceptionalRollOncePerSession; // 1
export interface InsightFromExceptionalInput { margin: number; alreadyEarnedThisSession?: boolean; }
export interface InsightFromExceptionalResult { eligible: boolean; amount: number; oncePerSession: true; notSilentlyAutoGrant: true; reason: string; }
export function insightFromExceptional(input: InsightFromExceptionalInput): InsightFromExceptionalResult {
  const exceptional = input.margin >= INSIGHT_EXCEPTIONAL_MARGIN; // EXCEPTIONAL (margin>=10)
  const blocked = !!input.alreadyEarnedThisSession; // once-per-session
  const eligible = exceptional && !blocked;
  return {
    eligible, amount: eligible ? INSIGHT_EARN.exceptionalRollOncePerSession : 0, oncePerSession: true, notSilentlyAutoGrant: true, // `may earn`; not silently auto-granted; GM/Player choice
    reason: !exceptional ? "Not Exceptional (margin<10)." : blocked ? "Once-per-session already used." : "Eligible: EXCEPTIONAL; may earn 1 Insight (not silently auto-granted)."
  };
}
