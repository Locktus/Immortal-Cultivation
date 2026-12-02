// P1.6 â€” Canonical wealth + crafting + treasure numbers (Core Ch.14/15/16/17; Codex; Body; nothing invented).
// `CONFLICT_REGISTER` #12/#13: spirit-stone XP corrected (Body Part V); Crafting Guide absent. Missing supplement flagged.

// --- Currency (Core Ch.17; Appendix A). Ratios hold; rename allowed; crowns mortal; spirit stones cultivator. ---
export const CURRENCY = ["crown", "low", "mid", "high", "superior"] as const;
export type Currency = (typeof CURRENCY)[number];
export const CROWNS_PER_LOW = 100;
export const LOW_PER_MID = 10;
export const MID_PER_HIGH = 10;
export const HIGH_PER_SUPERIOR = 10;
export const STARTING_CROWNS = 100; // + background grants
export const CURRENCY_XP: Record<Currency, number> = { crown: 0, low: 10, mid: 100, high: 1000, superior: 10000 }; // XP if absorbed (corrected; Body Part V)
// 1 Low=10XP, 10Low=1Mid=100XP, 1Mid=100, 1High=1000, 1Superior=10000. (Core Ch.17 mid-50 vs ratio conflict resolved.)

// --- Crafting (Core Ch.14; Crafting Guide absent; not invented). ---
export const CRAFTING_PROFESSIONS = ["artifactForging", "alchemy", "talisman"] as const; // artifactForging/alchemy/talisman
export type CraftingProfession = (typeof CRAFTING_PROFESSIONS)[number];
export const CRAFTING_RANK_MIN = 1; export const CRAFTING_RANK_MAX = 7;
export type CraftingRank = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const CRAFTING_TITLES = ["Apprentice", "Novice Craftsman", "Adept Craftsman", "Master Craftsman", "Grandmaster Craftsman", "Sage Craftsman", "Saint Craftsman"];
export const CRAFTING_GRADE_MAX = 8; // grades 1..8+; item grade
export type CraftingGrade = number; // 1..8+; high-quality materials >= item grade

// Crafting Roll DN by item grade (Core Ch.3/14; not invented).
export const CRAFTING_DN: Record<number, number> = { 1: 12, 2: 12, 3: 16, 4: 16, 5: 20, 6: 24, 7: 28, 8: 32 };
export function craftingDN(grade: number): number { return CRAFTING_DN[Math.max(1, Math.floor(grade))] ?? 32; }

// Advancing crafting Rank: 1 Insight + successful sessions; talent shortens (Average Â½, Superior Â¼, Supreme+ always 1). 
export const CRAFTING_SESSIONS_BASE: Record<number, number> = { 2: 3, 3: 6, 4: 9, 5: 12, 6: 15, 7: 18 };
export function craftingSessionsNeeded(targetRank: number, craftingTalentStep = 0): number {
  const base = CRAFTING_SESSIONS_BASE[targetRank] ?? 18;
  const talentFactor = craftingTalentStep >= 3 ? 0 : craftingTalentStep === 2 ? 0.25 : craftingTalentStep === 1 ? 0.5 : 1;
  return Math.max(1, Math.ceil(base * talentFactor));
}

// --- Treasures (Core Ch.16; not invented). ---
export const TREASURE_RANK_MIN = 1; export const TREASURE_RANK_MAX = 7; // rank ~ realm
export const PURITY = ["Low", "Mid", "High", "Perfect"] as const; export type Purity = (typeof PURITY)[number];
export const PURITY_MULTIPLIER: Record<Purity, number> = { Low: 0.75, Mid: 1.0, High: 1.25, Perfect: 1.5 };
export const COMPATIBILITY = ["Perfect", "Compatible", "Neutral", "Opposed", "Direct Conflict"] as const; export type Compatibility = (typeof COMPATIBILITY)[number];
export const COMPATIBILITY_MULTIPLIER: Record<Compatibility, number> = { Perfect: 1.5, Compatible: 1.2, Neutral: 1.0, Opposed: 0.5, "Direct Conflict": 0 };
export const TREASURE_XP_BY_RANK: Record<number, number> = { 1: 200, 2: 13500, 3: 1000000, 4: 39700000, 5: 136600000, 6: 317900000, 7: 955300000 }; // +purity/compat; reconciled R1 note in register

// Stability Value + Pill Stability Threshold (Ch.16; not invented). SV by rank; PST = Strength + physique mod; `Chronic Illness`...; body uses Strength.
export const SV_BY_RANK: Record<number, [number, number]> = { 1: [1,1], 2: [1,1], 3: [2,2], 4: [2,3], 5: [3,3], 6: [3,4], 7: [3,4] }; // typical SV ranges (Core Ch.16); not invented
export type StabilityValue = number;
export function pillStabilityThreshold(strengthRank: number, physiqueModifier = 0): number {
  return Math.max(0, strengthRank + physiqueModifier); // PST; physique mod +1/+2/+3 by rank; `Chronic Illness` sealed half rest etc separate
}
