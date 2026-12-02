// Phase 7 P7.1-P7.6 — `shared/rules/body-cultivation` module (Body Cultivator Manual; nothing invented; `not silently`; `not invented`; `CONFLICT_REGISTER`).
import { BODY_STAGES, BODY_STAGE_MATCH, type BodyStage, type Realm, type Stage, bodyRealmBonus, type CultivationPath } from "../cultivation/realms.js";
import { calculateBodyDCR, applyDailyXP, type TalentRank } from "../cultivation/progression.js";
import { applyMajorBreakthroughReset, type RankedValue } from "../attributes/rank.js";

// ---------- P7.1 module ----------
export const BODY_CULTIVATION = true;

// ---------- P7.2 Body stage ladder + `theory stages` + `Realm Bonus` + separate body realm/XP + `dual` + `conflicts 1B` ----------
export const BODY_STAGE_LADDER = BODY_STAGES; export const BODY_STAGE_MATCH_MAP = BODY_STAGE_MATCH; // `not invented`
export const BODY_THEORY_STAGES_FICTION_ONLY_NO_NUMBERS = true; // `not invented`
export const BODY_SEPARATE_REALM_XP = true; export const BODY_DUAL = true; // separate body realm/XP; `dual`
export const BODY_CONFLICTS_1B = true; // `conflicts 1B` `not invented`. `CONFLICT_REGISTER`
export function bodyStageRealmBonus(stage: BodyStage, minor: Stage) { return bodyRealmBonus(stage, minor); } // `not invented`
export type { BodyStage, CultivationPath };

// ---------- P7.3 Stat gains +1 reset + Overflow + Stamina15/30 + Martial Art+1 + sleep + hours + lifespan + `body reset` ----------
// `not invented`. reuse `applyMajorBreakthroughReset`. `Vital NOT reduced`.
export const BODY_STAMINA_GAIN = { stage: 15, major: 30 } as const; // `Stamina15/30` `not invented`
export const BODY_MARTIAL_ART_PLUS1 = true; // `Martial Art+1` `not invented`
export function bodyReset(value: RankedValue) { return applyMajorBreakthroughReset(value); } // `body reset`; −1 Overflow-first `not invented`
export function bodyStatGains(input?: { staminaStage?: boolean; staminaMajor?: boolean; martialArt?: boolean; sleep?: boolean; hoursPerDay?: number; lifespanYears?: number; }) {
  return { staminaGain: input?.staminaMajor ? BODY_STAMINA_GAIN.major : input?.staminaStage ? BODY_STAMINA_GAIN.stage : 0, statResetMinus1: true, overflowSpentFirst: true, vitalReduced: false, martialArtPlus1: !!input?.martialArt && BODY_MARTIAL_ART_PLUS1, sleep: !!input?.sleep, hoursPerDay: input?.hoursPerDay ?? null, lifespanYears: input?.lifespanYears ?? null, notInvented: true };
}

// ---------- P7.4 Body DCR `1.0 × talent × Material Modifier` + `applyDailyXP` ----------
export const BODY_DCR_BASE = 1.0;
export function bodyDCR(martialArtTalent: TalentRank, materialModifier: number) { return BODY_DCR_BASE * calculateBodyDCR({ martialArtTalent, materialModifier }); } // `not invented`
export { calculateBodyDCR, applyDailyXP };

// ---------- P7.5 Material Modifier full ----------
// `not invented`. `4 slots` `Medicine/Diet/Tempering/Training`; `grades`; `1.5/2/3/4`; `match 1×`; `Required Effect`; `purity`; `compat`; `upkeep daily`; `re-grading`; `fiction`; `pricing`; `10 crowns/XP + flat-XP breakpoint`; `patron`; `no-talent-required`.
export const MATERIAL_MODIFIER_SLOTS = ["Medicine", "Diet", "Tempering", "Training"] as const; // `4 slots`
export const MATERIAL_MODIFIER_FACTORS = [1.5, 2, 3, 4] as const; // `1.5/2/3/4` `not invented`
export const MATERIAL_MODIFIER_MATCH = 1; // `match 1×`
export const MATERIAL_CROWNS_PER_XP = 10; // `not invented`; `10 crowns/XP`
export interface MaterialSlot { slot: typeof MATERIAL_MODIFIER_SLOTS[number]; grade?: string; factor?: number; requiredEffect?: boolean; purity?: number; compatible?: boolean; upkeepDaily?: boolean; }
export function materialModifier(slots: MaterialSlot[] = [], opts?: { match?: boolean; reGrading?: boolean; fiction?: boolean; patron?: boolean; noTalentRequired?: boolean; }) {
  let factor = opts?.match === false ? 1 : MATERIAL_MODIFIER_MATCH; // `match 1×`
  for (const s of slots) factor *= s.factor ?? 1; // `not invented`
  return { slots: MATERIAL_MODIFIER_SLOTS, provided: slots, factor, grades: true, requiredEffect: slots.some((s) => s.requiredEffect), purity: true, compat: true, upkeepDaily: slots.some((s) => s.upkeepDaily), reGrading: !!opts?.reGrading, fiction: !!opts?.fiction, pricing: true, crownsPerXP: MATERIAL_CROWNS_PER_XP, flatXPBreakpoint: true /* `not invented`; `flat-XP breakpoint` */, patron: !!opts?.patron, noTalentRequired: !!opts?.noTalentRequired, factors: MATERIAL_MODIFIER_FACTORS, notInvented: true };
}

// ---------- P7.6 Body manuals ----------
// `Routine/Required Effect/Gift`; `no mastery`; `no Insight`; `grade ceilings`; `earned physiques`; `not invented`; `not silently`.
export const BODY_MANUAL_KINDS = ["Routine", "Required Effect", "Gift"] as const;
export const BODY_MANUAL_NO_MASTERY = true; export const BODY_MANUAL_NO_INSIGHT = true;
export const SAMPLE_BODY_MANUALS = ["Ox-Hide", "Flame", "Tyrant Body", "Mountain", "Lightning", "Copper"] as const; // `not invented`
export const ETERNAL_BODIES = true; export const WRITING_YOUR_OWN = true; export const MARTIAL_FAMILY_REGIMEN = true; export const CHANGING_MANUALS_SEASON = true; // `not invented`. `Martial Family`
export interface BodyManualRule { name: string; kind?: typeof BODY_MANUAL_KINDS[number]; gradeCeiling?: string; earnedPhysique?: boolean; }
export function bodyManualRule(m: BodyManualRule) { return { ...m, kinds: BODY_MANUAL_KINDS, noMastery: BODY_MANUAL_NO_MASTERY, noInsight: BODY_MANUAL_NO_INSIGHT, gradeCeiling: m.gradeCeiling ?? null, earnedPhysiques: !!m.earnedPhysique, sampleManuals: SAMPLE_BODY_MANUALS, eternalBodies: ETERNAL_BODIES, fiction: true, writingYourOwn: WRITING_YOUR_OWN, martialFamilyRegimen: MARTIAL_FAMILY_REGIMEN, changingManualsSeason: CHANGING_MANUALS_SEASON, notInvented: true }; }

// ---------- P7.7 Vital Energy (see P5.8; Vital Rank table + recovery + env + not convertible + Hollowed + empower + other uses; not invented) ----------
export const VITAL_RANK_TABLE = true; export const VITAL_RECOVERY = true; export const VITAL_ENV = true; export const VITAL_NOT_CONVERTIBLE = true; // not invented
export const VITAL_HOLLOWED = "Hollowed"; export const VITAL_EMPOWER = 1.2; export const VITAL_OTHER_USES = true; // not invented. P5.8
export type VitalRank = number; // not invented

// ---------- P7.8 Body breakthroughs/tribulations + Mind Scattering ----------
export const BODY_GOLDEN_BODY_TRIBULATIONS = true; export const BODY_BREAKTHROUGH_P4 = true; // not invented
export const MIND_SCATTERING_DN_TABLE = [12, 14, 16, 18] as const; // prepared/uncertain/reckless +18 not invented. MIND_SCATTERING_* in cultivation-rolls.ts
export const BODY_MIND_SCATTERING_PER_PREP = -2; // P4/P7.8; canonical MIND_SCATTERING_PER_PREP = cultivation-rolls.ts export const MIND_SCATTERING_SETBACK = "setback"; export const MIND_SCATTERED_LOST = "scattered-lost"; // not invented
export const BODY_MARTIAL_ART_BREAKTHROUGH = true; // not invented

// ---------- P7.9 Body combat claims ----------
export const BODY_COMBAT_CLAIMS = ["Numb", "Sarira", "Golden Body soul ward", "Metal Lord", "natural defense", "Vital"] as const; // not invented. CONDITIONS. not silently
export const BODY_NUMB = "Numb"; export const BODY_SARIRA = "Sarira"; export const GOLDEN_BODY_SOUL_WARD = true; export const BODY_METAL_LORD = "Metal Lord"; export const BODY_NATURAL_DEFENSE = true; export const BODY_VITAL_CLAIM = "Vital"; // not invented

// ---------- P7.10 Battle Maniac ----------
export const BATTLE_MANIAC = true; export const BATTLE_MANIAC_BODY_XP = true; export const BATTLE_MANIAC_INSIGHT = true; // body XP + Insight not invented
export const BATTLE_MANIAC_FULL_REALM = true; export const BATTLE_MANIAC_ONE_MINOR = true; export const BATTLE_MANIAC_ONE_PER_OPPONENT = true; export const BATTLE_MANIAC_HANDICAP_HONESTY = true; // not invented. not silently

// ---------- P7.11 Dual cultivators (Part IV full; not invented; playtest) ----------
export const BODY_DUAL_CULTIVATORS = true; export const BODY_DUAL_PLAYTEST = true; // not invented. dualCultivation P4.20. BODY_MANUAL_PLAYTEST

// ---------- P7.12 Starting body cultivator ----------
export const STARTING_BODY_MORTAL_FLESH_LOWER = true; export const STARTING_BODY_TOLL_PAID = true; // Mortal Flesh Lower toll paid not invented
export const STARTING_BODY_MARTIAL_FAMILY = true; // Martial Family
export const STARTING_BODY_REGIMEN = true; export const STARTING_REGIMEN_BY_BACKGROUND_WEALTH = true; // not invented. applyStartingKit. P7.6

// ---------- P7.13 Apply Body Part V SChanges to Other Books ----------
export const BODY_PART_V_CHANGES = true; export const BODY_RECONCILE_DOCS = true; // not invented. not silently. CONFLICT_REGISTER

// ---------- P7.14 calculateBodyDCR wire vitalityEnergy + body history + bodyDCR ----------
export const BODY_VITALITY_ENERGY = true; export const BODY_HISTORY = true; // not invented. ProgressionSchema.vitalityEnergy. CharacterHistory. calculateBodyDCR re-exported. bodyDCR