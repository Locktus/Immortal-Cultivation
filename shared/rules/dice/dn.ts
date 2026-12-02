// P1.9 — Canonical DN + degree→effect + horde + crafting + social + knowledge + cultivation + weak-point + proficiency + threat tier.
// Core Rulebook Ch.2/3/13/14/19; Appendix A; nothing invented. `CRAFTING_DN` in P1.6. `NOT a roll when trivial/fiction settles`.

// --- Difficulty Numbers (Ch.2; Appendix A). `DN` set by task for average person of realm; adjust for conditions not who rolls. ---
export const DN_EASY = 8; export const DN_MODERATE = 12; export const DN_HARD = 16; export const DN_VERY_HARD = 20; export const DN_EXTREME = 24; export const DN_NEAR_IMPOSSIBLE = 28; export const DN_MYTHIC = 32;
export const DN_PRESETS: Array<{ dn: number; name: string; what: string }> = [
  { dn: 8, name: "Easy", what: "Any competent cultivator should manage this." },
  { dn: 12, name: "Moderate", what: "Requires focus and some ability." },
  { dn: 16, name: "Hard", what: "Pushes most cultivators to their limit." },
  { dn: 20, name: "Very Hard", what: "Only the talented or well-prepared succeed." },
  { dn: 24, name: "Extreme", what: "A feat that earns reputation in your realm." },
  { dn: 28, name: "Near-Impossible", what: "Reserved for legendary acts." },
  { dn: 32, name: "Mythic", what: "Heaven itself seems to resist you." }
];

// Degrees of success (Ch.2; Appendix A).
export type Degree = "COMPLICATION" | "SIMPLE_FAILURE" | "NARROW_SUCCESS" | "CLEAN_SUCCESS" | "STRONG_SUCCESS" | "EXCEPTIONAL";
export const DEGREE_EFFECT: Record<Degree, string> = {
  COMPLICATION: "You fail and something goes wrong beyond the failure itself.",
  SIMPLE_FAILURE: "You fail, with no added consequence.",
  NARROW_SUCCESS: "You succeed, but at a cost or with a limitation.",
  CLEAN_SUCCESS: "You succeed cleanly.",
  STRONG_SUCCESS: "You succeed and gain an added benefit.",
  EXCEPTIONAL: "An outstanding result. May earn Insight."
};
export function degreeFor(margin: number): Degree {
  if (margin < 0) return margin <= -5 ? "COMPLICATION" : "SIMPLE_FAILURE";
  if (margin === 0) return "NARROW_SUCCESS";
  return margin <= 4 ? "CLEAN_SUCCESS" : margin <= 9 ? "STRONG_SUCCESS" : "EXCEPTIONAL";
}

// Chapter 3 stat+talent pairings + DN tables (not forced; GM).
export const STAT_TALENT_PAIRINGS: Array<{ activity: string; stat: string; talent: string }> = [
  { activity: "Meditation, cultivation checks, resisting deviation", stat: "Willpower", talent: "Cultivation" },
  { activity: "Learning, deciphering, recalling lore, innovating", stat: "Willpower", talent: "Comprehension" },
  { activity: "Forging, heavy labor, forcing, enduring", stat: "Strength", talent: "Artifact Forging where applies" },
  { activity: "Alchemy, drawing talismans", stat: "Willpower", talent: "Alchemy/Talisman" },
  { activity: "Persuasion, command, intimidation", stat: "Willpower", talent: "None (Realm Bonus)" },
  { activity: "Reading a room, stealth, sleight", stat: "Agility", talent: "None" },
  { activity: "Racing, dodging, pursuit", stat: "Agility", talent: "Movement" }
];

export const CULTIVATION_CHECK_DN = {
  meditatingNoisyHostile: 12, meditatingWoundedUnderThreat: 16, resistingQiDeviationAfterBacklash: 16,
  absorbingElixirOneRealmAbove: 16, absorbingElixirTwoRealmsAbove: 20, absorbingElixirThreePlusAbove: 24,
  attemptingBreakthroughMinimalResources: 20
};

// Social (Ch.3; disposition base + adjust; Presence adds target Realm Bonus to DN).
export const SOCIAL_DN: Record<string, number> = { Friendly: 8, Neutral: 12, Wary: 16, Hostile: 20, "Sworn enemy": 24 };
export const SOCIAL_DN_ADJUST = { trivialFavor: -4, costsTargetSomethingReal: 4, endangersOrRuins: 8 };

// Knowledge (Ch.3).
export const KNOWLEDGE_DN = { commonKnowledge: 8, specializedLore: 12, rareOrGuardedLore: 16, secretKnowledge: 20, forbiddenOrLostKnowledge: 24 };

// Resolve roll (Ch.2; Willpower+Realm; what choice costs; `not to override players`).
export const RESOLVE_DN = [8, 12, 16, 20];

// Weak point (Ch.12; Core Roll Willpower+Realm+Comprehension DN12; degree→PL; cap +4).
export const WEAK_POINT_DN = 12; export const WEAK_POINT_CAP = 4;
export const WEAK_POINT_BONUS: Record<Degree, number> = { COMPLICATION: -2, SIMPLE_FAILURE: 0, NARROW_SUCCESS: 2, CLEAN_SUCCESS: 2, STRONG_SUCCESS: 3, EXCEPTIONAL: 4 };

// Weapon proficiency Learning Roll DN (Ch.11).
export const PROFICIENCY_DN: Record<string, number> = { Basic: 8, Proficient: 12, Expert: 16, Master: 20, Grandmaster: 25 };
export const PROFICIENCY_INSIGHT = 2; // per rank; Expert+ also combat experience

// Crafting DN re-export note: see P1.6 `CRAFTING_DN`; crafting `Realm Bonus`; grade≤Rank no penalty; +1 Pressure; +2 fails.

// --- Hordes (Ch.13; not invented). shared Stamina; traits; five levers; break. ---
export const HORDE_TRAITS = ["Momentum", "Relentless", "Disciplined", "Swarming", "Evasive", "Armored"] as const;
export type HordeTrait = (typeof HORDE_TRAITS)[number];
export const HORDE_LEVERS = ["Strike", "Hinder", "Channel", "Break", "Protect"] as const;
export const HORDE_SCALE_STRIKE = { Minor: 5, Moderate: 10, Major: 20, Grand: 30 }; // % max Stamina
export const HORDE_SCALE_DEGREE = { COMPLICATION: 0, SIMPLE_FAILURE: 0.25, NARROW_SUCCESS: 0.5, CLEAN_SUCCESS: 1, STRONG_SUCCESS: 1.5, EXCEPTIONAL: 2 };
export const HORDE_BREAK_BASE = 25; export const HORDE_BREAK_MAX = 50; // +5/setback +10 terrifying; trait replaces base
export const HORDE_MOMENTUM_FACTOR = 1.3; export const HORDE_ARMORED_SEVERITY_STEP = 1;

// --- Antagonists / threat tiers / PL gap (Ch.19; not invented; Bestiary absent). ---
export const THREAT_TIERS = ["Minion", "Soldier", "Elite", "Champion", "Boss", "Calamity"] as const;
export type ThreatTier = (typeof THREAT_TIERS)[number];
export const PL_GAP_RANK3: Record<string, [number, number]> = {
  "Qi Gathering": [3, 12], "Foundation Establishing": [15, 24], "Golden Core": [27, 36], "Nascent Soul": [39, 48],
  "Soul Palace": [51, 60], "Enlightenment": [63, 72], "Ascension": [75, 84]
};
