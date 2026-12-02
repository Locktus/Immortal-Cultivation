// P1.3 — Canonical realm model (Core Rulebook Ch.6/7 Appendix A/D; Body Cultivator Manual; nothing invented).
// 7 spirit realms × 4 stages; Realm Bonus +1..+28; spirit vs body separate; body-ladder match; stage XP; stat reset.
// Body full table / Vital Energy is P7; `BODY_STAGE_MATCH` + `BODY_STAGE_TABLE` here for P1.3.

export const STAGES = ["Lower", "Middle", "Upper", "Peak"] as const;
export type Stage = (typeof STAGES)[number];

export const REALMS = [
  "Qi Gathering", "Foundation Establishing", "Golden Core", "Nascent Soul", "Soul Palace", "Enlightenment", "Ascension"
] as const;
export type Realm = (typeof REALMS)[number];

// Realm Bonus [Lower, Middle, Upper, Peak].
export const REALM_BONUS: Record<Realm, [number, number, number, number]> = {
  "Qi Gathering": [1, 2, 3, 4],
  "Foundation Establishing": [5, 6, 7, 8],
  "Golden Core": [9, 10, 11, 12],
  "Nascent Soul": [13, 14, 15, 16],
  "Soul Palace": [17, 18, 19, 20],
  "Enlightenment": [21, 22, 23, 24],
  "Ascension": [25, 26, 27, 28]
};

export const REALM_LIFESPAN: Record<Realm, number> = {
  "Qi Gathering": 100, "Foundation Establishing": 300, "Golden Core": 500, "Nascent Soul": 1000,
  "Soul Palace": 3000, "Enlightenment": 5000, "Ascension": 10000
};

export const REALM_HOURS_PER_DAY: Record<Realm, number | string> = {
  "Qi Gathering": 16, "Foundation Establishing": "20–22", "Golden Core": 24, "Nascent Soul": 24,
  "Soul Palace": 24, "Enlightenment": 24, "Ascension": 24
};

export const REALM_SLEEP: Record<Realm, string> = {
  "Qi Gathering": "8 hours", "Foundation Establishing": "2–4 hours", "Golden Core": "Negligible",
  "Nascent Soul": "None", "Soul Palace": "None", "Enlightenment": "None", "Ascension": "None"
};

export const REALM_GATEWAY: Record<Realm, string> = {
  "Qi Gathering": "Drawing the first strand of qi into the body",
  "Foundation Establishing": "Forming the first spiritual pillar",
  "Golden Core": "Condensing ten pillars into a golden core",
  "Nascent Soul": "Passing the lightning tribulation",
  "Soul Palace": "Building a palace in the Knowledge Sea",
  "Enlightenment": "Declaring a dao",
  "Ascension": "Surviving the heavenly tribulation"
};

// Golden Core DCR multiplier by stage (Core Ch.6; not Power Level).
export const GOLDEN_CORE_MULTIPLIER: Record<Stage, number> = { Lower: 1.25, Middle: 1.5, Upper: 1.75, Peak: 2.0 };

// Foundation Establishing Qi pillars (Core Ch.6 + Pavilion): 3/6/9/10; +10% per pillar to qi attacks/effects.
export const QI_PILLARS: Record<Stage, number> = { Lower: 3, Middle: 6, Upper: 9, Peak: 10 };

// Stage XP cost per stage (Core Ch.7; NOT running total; carry-forward; Lower toll for major breakthrough; Ascension Peak no stage).
export const STAGE_XP: Record<Realm, [number, number, number, number]> = {
  "Qi Gathering": [180, 1124, 2875, 5982],
  "Foundation Establishing": [13554, 101456, 496655, 894492],
  "Golden Core": [1004967, 2841871, 4635110, 11013969],
  "Nascent Soul": [39669348, 61635159, 89415058, 227789313],
  "Soul Palace": [136558566, 179891015, 232013161, 639182624],
  "Enlightenment": [317946454, 458136001, 666103566, 1716625122],
  "Ascension": [955299957, 1247051425, 1580647829, 4391613252]
};

// Major breakthrough: −1 to every stat (Core Ch.6/7; Body); Overflow spent first; Vital Rank NOT reduced (Body).
export function realmResetStatDelta(): number { return -1; }

export type CultivationPath = "spirit" | "body" | "both";
export const REALM_RENAME_ALLOWED = true; // worlds may rename realms; keep 7 realms + 4 stages + Realm Bonus (Ch.18)

// --- Body cultivation ladder (Body Manual; P7 full; here matching + minimal table for P1.3) ---
export const BODY_STAGES = [
  "Mortal Flesh", "Bone-Refining", "Soul Forming", "Mind Scattering", "Sarira", "Nirvana", "Golden Body"
] as const;
export type BodyStage = (typeof BODY_STAGES)[number];

// Body Realm Bonus matches spirit realm in order (+1..+28); Mortal Flesh=QG ... Golden Body=Ascension.
export const BODY_STAGE_MATCH: Record<BodyStage, Realm> = {
  "Mortal Flesh": "Qi Gathering",
  "Bone-Refining": "Foundation Establishing",
  "Soul Forming": "Golden Core",
  "Mind Scattering": "Nascent Soul",
  "Sarira": "Soul Palace",
  "Nirvana": "Enlightenment",
  "Golden Body": "Ascension"
};

export function bodyRealmBonus(stage: BodyStage, minor: Stage): number {
  const realm = BODY_STAGE_MATCH[stage];
  return REALM_BONUS[realm][STAGES.indexOf(minor)];
}

// Body stage table (Body Part I; stage XP is P7 full; here matching + lifespan + sleep). Playtest; not invented.
export const BODY_STAGE_MATCH_MINOR = STAGES;
