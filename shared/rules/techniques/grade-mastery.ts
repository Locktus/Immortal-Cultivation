// P1.4 â€” Canonical technique/art/spell grade + mastery model (Core Ch.7/8/9/10/11; Pavilion; Body Manuals; nothing invented).
// `Grade` sophistication (not power); `Mastery` track; SE cost reduction; cultivation DCR mastery; Learning Roll DN.
// No flat PL from mastery; SE + fiction grow; `Grandmaster` requires self-authored act; `Grandmaster` DCR mult GM-set.

export const GRADES = ["Mortal", "Spirit", "Earth", "Heaven", "Saint"] as const;
export type Grade = (typeof GRADES)[number];

// Technique base rate + realm ceiling by grade (Core Ch.8; Pavilion; not invented; ranges author-set within grade).
export const TECHNIQUE_GRADE: Record<Grade, { baseRateRange: [number, number]; realmCeiling: string; combatBonusRange: [number, number]; insightToLearn: number }> = {
  Mortal: { baseRateRange: [1, 2], realmCeiling: "Foundation Establishing Peak", combatBonusRange: [1, 1], insightToLearn: 1 },
  Spirit: { baseRateRange: [3, 5], realmCeiling: "Nascent Soul Peak", combatBonusRange: [2, 3], insightToLearn: 2 },
  Earth: { baseRateRange: [6, 8], realmCeiling: "Soul Palace Peak", combatBonusRange: [4, 6], insightToLearn: 4 },
  Heaven: { baseRateRange: [9, 12], realmCeiling: "Enlightenment Peak", combatBonusRange: [7, 9], insightToLearn: 7 },
  Saint: { baseRateRange: [13, 999], realmCeiling: "None (Ascension and beyond)", combatBonusRange: [10, 20], insightToLearn: 12 }
};

// Martial-art tier (Core Ch.9; combat bonus + SE + Insight; author-set within tier).
export const MARTIAL_TIERS = GRADES;
export type MartialTier = Grade;

// Spell rank 1..7 (Core Ch.10; +PL + SE + Insight; realm-equivalent; not realm-gated; >1 above realm at Pressure).
export const SPELL_RANKS = [1, 2, 3, 4, 5, 6, 7] as const;
export type SpellRank = (typeof SPELL_RANKS)[number];
export const SPELL_CASTING_TYPES = ["Instant cast", "1â€“3 round charge", "Hand seals or chanting", "Ritual casting"] as const;
export type Casting = (typeof SPELL_CASTING_TYPES)[number];

export const MASTERY_RANKS = ["Untrained", "Basic", "Proficient", "Expert", "Master", "Grandmaster"] as const;
export type Mastery = (typeof MASTERY_RANKS)[number];
export type MasteryRank = Mastery;

// SE cost reduction measured from base (Core Ch.9/10; not stacked). Full/Full/âˆ’20%/âˆ’25%/âˆ’50%/âˆ’50%.
export const MASTERY_SE: Record<Mastery, number> = {
  Untrained: 1, Basic: 1, Proficient: 0.8, Expert: 0.75, Master: 0.5, Grandmaster: 0.5
};
export function masterySeCost(baseSeCost: number, mastery: Mastery): number {
  return Math.max(0, Math.ceil(baseSeCost * MASTERY_SE[mastery]));
}

// Cultivation-technique mastery DCR multiplier (Core Ch.7; applied last). `Grandmaster` GM-set.
export const MASTERY_CULTIVATION: Record<Mastery, number> = {
  Untrained: 1.0, Basic: 1.1, Proficient: 1.25, Expert: 1.5, Master: 2.0, Grandmaster: 1 // Grandmaster: GM-set
};
export const MASTERY_GM_GRANDMASTER = true; // Grandmaster multiplier set by GM per actual self-evolution (not invented)

// Learning Roll DN for mastery advancement (Core Ch.7; d20 + relevant talent + Comprehension).
export const MASTERY_LEARNING_DN: Record<string, number> = {
  "Untrained->Basic": 8, "Basic->Proficient": 12, "Proficient->Expert": 16, "Expert->Master": 20, "Master->Grandmaster": 24
};
export type MasteryDN = keyof typeof MASTERY_LEARNING_DN;
// Insight cost to advance mastery (â€  Comprehension discount min1): 1/2/4/7/12.
export const MASTERY_INSIGHT_COST = [1, 2, 4, 7, 12] as const;
// Grandmaster requires self-authored act (not just Insight). 
export const GRANDMASTER_REQUIRES_SELF_AUTHORSHIP = true;
