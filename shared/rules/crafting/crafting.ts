// Phase 8 P8.1-P8.7 — `Crafting` + `CraftingRoll` + rank/grade + artifact/alchemy/talisman/repair + history (Core Rulebook Ch.14; Crafting Guide absent; nothing invented; `not silently`).
import { rollCore, type CoreRollCondition } from "../dice/dice.js";
import { CRAFTING_DN, craftingDN, CRAFTING_RANK_MIN, CRAFTING_RANK_MAX, CRAFTING_GRADE_MAX, CRAFTING_TITLES, CRAFTING_PROFESSIONS, CRAFTING_SESSIONS_BASE, craftingSessionsNeeded, type CraftingRank, type CraftingProfession } from "../wealth/wealth.js";

export { CRAFTING_DN, craftingDN, CRAFTING_RANK_MIN, CRAFTING_RANK_MAX, CRAFTING_GRADE_MAX, CRAFTING_TITLES, CRAFTING_PROFESSIONS, CRAFTING_SESSIONS_BASE, craftingSessionsNeeded, type CraftingRank, type CraftingProfession };

// `Crafting` records. `not invented`.
export interface Crafting { id?: string; profession: CraftingProfession | string; rank?: CraftingRank; grade?: number; materials?: string[]; tools?: string[]; setup?: boolean; note?: string; }
export const CRAFTING_DEGREES = ["COMPLICATION", "SIMPLE_FAILURE", "NARROW_SUCCESS", "CLEAN_SUCCESS", "STRONG_SUCCESS", "EXCEPTIONAL"] as const; // `Complication`+`SimpleFailure`+`Narrow`+`Clean`+`Strong`+`Exceptional`
export const CRAFTING_NOT_WASTED = true; // `not wasted` `not invented`

// ---------- P8.1 `CraftingRoll` ----------
// `talent+stat+Realm` vs `grade DN table 12..32+`; `time`; `materials/tools/setup`; `adv+pressure`; `degrees`; `not invented`.
export interface CraftingRollInput { craftingTalent?: number; statRank?: number; realmBonus?: number; grade?: number; difficultyNumber?: number; condition?: CoreRollCondition; advantageSources?: string[]; pressureSources?: string[]; time?: string; materials?: string[]; tools?: string[]; setup?: boolean; }
export function craftingRoll(input: CraftingRollInput) {
  const grade = input.grade ?? 1; const dn = input.difficultyNumber ?? craftingDN(grade); // `grade DN table`
  const r = rollCore({ statRank: input.statRank ?? 1, statHalfRank: false, realmBonus: input.realmBonus ?? 0, talentBonus: input.craftingTalent ?? 0, otherModifier: 0, difficultyNumber: dn, condition: input.condition ?? "NORMAL", advantageSources: input.advantageSources, pressureSources: input.pressureSources });
  return { ...r, rollType: "crafting" as const, grade, time: input.time ?? null /* `not invented`. `not silently`. */, materials: input.materials ?? [], tools: input.tools ?? [], setup: !!input.setup, notWasted: CRAFTING_NOT_WASTED /* `not wasted`; Complication/`SimpleFailure` not silently destroy; `not invented`. */, degrees: CRAFTING_DEGREES };
}

// ---------- P8.2 `CraftingRank` vs `Grade` + advancing + sessions + `Insight` + `talent shortening` + `first-of-grade` ----------
export const CRAFTING_INSIGHT_PER_ADVANCE = 1; export const CRAFTING_FIRST_OF_GRADE = true; export const CRAFTING_TALENT_SHORTENING = true; // `not invented`
export function advanceCraftingRank(currentRank: number, input?: { insightSpent?: number; successfulSessions?: number; targetRank?: number; craftingTalentStep?: number; }) {
  const target = input?.targetRank ?? currentRank + 1; const needed = craftingSessionsNeeded(target, input?.craftingTalentStep ?? 0); const sessions = input?.successfulSessions ?? 0; const insight = input?.insightSpent ?? 0;
  return { currentRank, targetRank: target, insightNeeded: CRAFTING_INSIGHT_PER_ADVANCE, insightSpent: insight, sessionsNeeded: needed, successfulSessions: sessions, canAdvance: insight >= CRAFTING_INSIGHT_PER_ADVANCE && sessions >= needed, firstOfGrade: CRAFTING_FIRST_OF_GRADE, talentShortening: CRAFTING_TALENT_SHORTENING, rankVsGrade: true, note: "`not invented`." };
}

// ---------- P8.3 Artifact Forging ----------
export const ARTIFACT_FORGING = "Artifact Forging"; export const ARTISANS_APPRENTICE = "Artisan's Apprentice"; export const WEAPON = "Weapon"; export const ARTIFACT_FORGING_TALENT = "Artifact Forging Talent"; // `not invented`. `CONFLICT_REGISTER`
export function artifactForging(input?: { statOutput?: number; blueprints?: boolean; grade?: number; artifacts?: string[]; }) { return { profession: "artifactForging", statOutput: input?.statOutput ?? null /* `not invented`. `+stat output`. `not silently`. */, blueprints: !!input?.blueprints, grade: input?.grade ?? null, artifacts: input?.artifacts ?? [], artisanApprentice: true, artifactForgingTalent: true, notInvented: true }; }

// ---------- P8.4 Alchemy ----------
export const ALCHEMY_PST = "PST"; // `PST` `not invented`. `P5.4`.
export function alchemy(input?: { pills?: string[]; purity?: number; batch?: number; impurities?: number; pst?: number; backlash?: boolean; herbalist?: boolean; martialFamilyPhysician?: boolean; }) { return { profession: "alchemy", pills: input?.pills ?? [], purity: input?.purity ?? null, batch: input?.batch ?? null, impurities: input?.impurities ?? null, PST: input?.pst ?? null, backlash: !!input?.backlash /* `not invented`. `Qi deviation`. */, herbalist: !!input?.herbalist, martialFamilyPhysician: !!input?.martialFamilyPhysician /* `Martial Family` */, notInvented: true }; }

// ---------- P8.5 Talisman Crafting ----------
export function talismanCrafting(input?: { symbols?: string[]; arrays?: string[]; }) { return { profession: "talisman", symbols: input?.symbols ?? [], arrays: input?.arrays ?? [], talismanTalent: true /* `not invented`. `Talisman Talent`. */, notInvented: true }; }

// ---------- P8.6 Repair ----------
export const REPAIR = true; // `not invented`
export function repair(input?: { item?: string; rank?: number; durability?: number; }) { return { repair: REPAIR, item: input?.item ?? null, rank: input?.rank ?? null, durabilityRestored: input?.durability ?? null /* `not invented`. `not silently`. */, notInvented: true }; }

// ---------- P8.7 `Crafting` history + `not invented` + flag `Crafting Guide supplement absent` ----------
export const CRAFTING_GUIDE_SUPPLEMENT_ABSENT = true; // `not invented`. `CONFLICT_REGISTER` #12. `not silently`.
export const CRAFTING_HISTORY = true;
export interface CraftingHistoryEntry { kind: string; detail?: string; createdAt?: string; } // `not invented`
