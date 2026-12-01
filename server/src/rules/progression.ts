export type TalentRank = "Inferior" | "Average" | "Superior" | "Supreme" | "Saint" | "God";
export type MasteryRank = "Untrained" | "Basic" | "Proficient" | "Expert" | "Master" | "Grandmaster";

export const TALENT_MULTIPLIERS: Record<TalentRank, number> = {
  Inferior: 1,
  Average: 2,
  Superior: 4,
  Supreme: 8,
  Saint: 16,
  God: 32
};

export const MASTERY_MULTIPLIERS: Record<MasteryRank, number> = {
  Untrained: 1,
  Basic: 1.1,
  Proficient: 1.25,
  Expert: 1.5,
  Master: 2,
  Grandmaster: 1
};

export function talentFromStep(step: number): TalentRank {
  const ranks: TalentRank[] = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"];
  return ranks[Math.max(0, Math.min(ranks.length - 1, step))];
}

export function calculateSpiritDCR(input: {
  techniqueBase: number;
  cultivationTalent: TalentRank;
  willpowerRank: number;
  opportunityModifier: number;
  mastery: MasteryRank;
  goldenCoreMultiplier?: 1 | 1.25 | 1.5 | 1.75 | 2;
}) {
  if (input.techniqueBase < 1 || input.techniqueBase > 13) throw new Error("Technique base must be from 1 to 13.");
  if (input.willpowerRank < 1) throw new Error("Willpower rank must be at least 1.");
  if (input.opportunityModifier <= 0) throw new Error("Opportunity modifier must be positive.");
  const mastery = input.mastery === "Grandmaster"
    ? 1
    : MASTERY_MULTIPLIERS[input.mastery];
  const dcr = input.techniqueBase
    * TALENT_MULTIPLIERS[input.cultivationTalent]
    * input.willpowerRank
    * input.opportunityModifier
    * mastery
    * (input.goldenCoreMultiplier ?? 1);
  return dcr;
}

export function calculateBodyDCR(input: {
  martialArtTalent: TalentRank;
  materialModifier: number;
}) {
  if (input.materialModifier <= 0) throw new Error("Material modifier must be positive.");
  return TALENT_MULTIPLIERS[input.martialArtTalent] * input.materialModifier;
}

export function insightCostForTalentPurchase(input: {
  talent: "cultivation" | "comprehension" | "weapon" | "crafting";
  targetStep: number;
}) {
  if (input.targetStep < 1 || input.targetStep > 5) throw new Error("Talent target step is outside the Insight table.");
  if (input.talent === "cultivation") return 3;
  const costs = [3, 6, 12, 20, 35];
  return costs[input.targetStep - 1];
}

export function applyComprehensionDiscount(baseCost: number, comprehensionStep: number) {
  const discounts: Record<TalentRank, number> = {
    Inferior: 0,
    Average: 1,
    Superior: 2,
    Supreme: 3,
    Saint: 4,
    God: 5
  };
  return Math.max(1, baseCost - discounts[talentFromStep(comprehensionStep)]);
}

export function applyDailyXP(dcr: number, hours: number, days: number) {
  if (dcr <= 0 || hours < 0 || days < 0) throw new Error("Progression values must be non-negative.");
  return dcr * hours * days;
}
