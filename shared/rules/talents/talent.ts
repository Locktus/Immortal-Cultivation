// P1.2 — Canonical Talent model (Core Rulebook Ch.4 "Talents"; Appendix A/B; Cultivator's Codex "Talent ceiling"/"Half-ranks").
// 6-step scale + ½; +1 to relevant rolls per step +½; cultivation multiplier ×1/2/4/8/16/32; Comprehension discount.
// Nothing granted at character creation raises a Talent above Supreme; Saint/God reached through play.
// `martialArt` cannot be raised with Insight (only completing Bone-Refining, rare items/events, earned Physique; Body Part III).
// `cultivation` Talent always costs 3 Insight, undiscounted; Comprehension/Weapon/Crafting use 3/6/12/20/35 † min1.

export const TALENT_RANKS = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"] as const;
export type TalentRank = (typeof TALENT_RANKS)[number];

export const TALENT_ROLL_BONUS: Record<TalentRank, number> = {
  Inferior: 0, Average: 1, Superior: 2, Supreme: 3, Saint: 5, God: 8
};

export const TALENT_MULTIPLIER: Record<TalentRank, number> = {
  Inferior: 1, Average: 2, Superior: 4, Supreme: 8, Saint: 16, God: 32
};

export const COMPREHENSION_DISCOUNT: Record<TalentRank, number> = {
  Inferior: 0, Average: 1, Superior: 2, Supreme: 3, Saint: 5, God: 6
};

export const CULTIVATION_TALENT_INSIGHT_COST = 3;
export const TALENT_INSIGHT_COST_STEPS = [3, 6, 12, 20, 35] as const; // Comprehension/Weapon/Crafting; † min1

// The 8 core Talents (Core Ch.4). Weapon Specialty is taken per weapon (Ch.4/11); `martialArt` body rules differ (Body).
export const TALENTS = [
  "artifactForging", "alchemy", "talisman", "martialArt", "spells", "movement", "cultivation", "comprehension"
] as const;
export type Talent = (typeof TALENTS)[number];
export const WEAPON_SPECIALTY = "weaponSpecialty"; // per-weapon Talent (e.g. Sword, Spear, Bow, Fist, ...); Weapon Talent multiplies weapon arts/techniques

export function talentFromStep(step: number): TalentRank {
  const safe = Number.isFinite(step) ? Math.floor(step) : 0;
  return TALENT_RANKS[Math.max(0, Math.min(TALENT_RANKS.length - 1, safe))];
}

export function talentStep(rank: TalentRank): number { return TALENT_RANKS.indexOf(rank); }

/** Roll bonus from a Talent rank + optional ½ (half-rank adds +1 to rolls; does not raise step/multiplier/discount). */
export function talentRollBonus(rank: TalentRank, half = false): number {
  return TALENT_ROLL_BONUS[rank] + (half ? 1 : 0);
}

export function talentMultiplier(rank: TalentRank): number { return TALENT_MULTIPLIER[talentFromStep(talentStep(rank))]; }

/** Comprehension Insight discount; min 1; `cultivation` always 3 (handled separately); uses integer step. */
export function comprehensionDiscount(baseCost: number, comprehensionStep: number): number {
  return Math.max(1, baseCost - COMPREHENSION_DISCOUNT[talentFromStep(comprehensionStep)]);
}

/** Character-creation ceiling: nothing at creation raises a Talent above Supreme (incl. ½). */
export const CREATION_TALENT_CEILING_STEP = talentStep("Supreme"); // 3; +½ allowed to 3.5 by half-rank rules; not Saint
