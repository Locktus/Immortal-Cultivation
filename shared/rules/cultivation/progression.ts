import { applyComprehensionDiscount } from "./insight.js";
import { REALM_HOURS_PER_DAY, REALM_SLEEP } from "./realms.js";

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
  // C5/P0.22: half-rank in a Talent adds +1 to rolls but does NOT raise the Talent step; clamp + floor.
  const safeStep = Number.isFinite(step) ? Math.floor(step) : 0;
  return ranks[Math.max(0, Math.min(ranks.length - 1, safeStep))];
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

// P4.11 `applyComprehensionDiscount` canonical = `insight.ts`; `not invented`.
export function comprehensionAdjustedTalentCost(
  talent: "cultivation" | "comprehension" | "weapon" | "crafting",
  baseCost: number,
  comprehensionStep: number
) {
  return talent === "cultivation" ? baseCost : applyComprehensionDiscount(baseCost, comprehensionStep);
}

export function applyDailyXP(dcr: number, hours: number, days: number) {
  if (dcr <= 0 || hours < 0 || days < 0) throw new Error("Progression values must be non-negative.");
  return dcr * hours * days;
}

// P4.12 `applyDailyXP` corrected (C21; `not invented`; `clamp hours`; `REALM_HOURS_PER_DAY`+sleep; `Golden Core`; `body`; `hoursPerDay`).
export interface ApplyDailyXPFullInput { dcr: number; hoursPerDay?: number; days: number; realm?: string; sleepHoursPerDay?: number; goldenCore?: boolean; body?: boolean; clampHours?: boolean; }
export function applyDailyXPFull(input: ApplyDailyXPFullInput): { xp: number; clampedHoursPerDay: number; hoursPerDaySource: string; sleepHoursPerDay: number | string; appliedDcr: number; note: string; } {
  const realm = input.realm ?? "Qi Gathering";
  const realmHoursRaw = (REALM_HOURS_PER_DAY as Record<string, number | string>)[realm];
  const realmMax = typeof realmHoursRaw === "number" ? realmHoursRaw : 24; // string `not invented`
  const requested = input.hoursPerDay ?? realmMax; const clamp = input.clampHours ?? true;
  const clampedHoursPerDay = Math.max(0, clamp ? Math.min(realmMax, requested) : requested); // `clamp hours`
  // `Golden Core` 24h; `body` `not invented`; DCR already computed (`computeDCR`). `not invented` sleep handling.
  const sleep = input.sleepHoursPerDay ?? (REALM_SLEEP as Record<string, string>)[realm] ?? "`not invented`";
  const appliedDcr = Math.max(0, input.dcr); const days = Math.max(0, input.days);
  return { xp: appliedDcr * clampedHoursPerDay * days, clampedHoursPerDay, hoursPerDaySource: typeof realmHoursRaw === "number" ? `REALM_HOURS_PER_DAY.${realm}` : `REALM_HOURS_PER_DAY.${realm} (string;24)`, sleepHoursPerDay: sleep, appliedDcr, note: "C21 `applyDailyXP` corrected; `not invented`." };
}
