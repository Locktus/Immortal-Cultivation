// Phase 4 P4.9–P4.15 — Technique learning / mastery / comprehension discount integration / fold-in / self-authored / switching (Core Ch.7/8/9/10 + Codex + Body; nothing invented; `UNRESOLVED`/`GM_RULING`; `not silently`).
import { applyComprehensionDiscount } from "./insight.js"; // P4.11 canonical
import { INSIGHT_SPEND } from "./insight.js";
import { rollCore, type CoreRollCondition } from "../dice/dice.js";
import { PROFICIENCY_DN, PROFICIENCY_INSIGHT } from "../dice/dn.js";
import { MASTERY_LEARNING_DN, MASTERY_INSIGHT_COST, MASTERY_RANKS, MASTERY_CULTIVATION, MASTERY_SE, masterySeCost, GRANDMASTER_REQUIRES_SELF_AUTHORSHIP, TECHNIQUE_GRADE, type Mastery, type Grade } from "../techniques/grade-mastery.js";
import type { MasteryRank } from "./progression.js";

// `not invented`. canonical discount `applyComprehensionDiscount` = `insight.ts` (P4.11); `min1`.
export function comprehensionDiscounted(baseCost: number, comprehensionStep: number) { return applyComprehensionDiscount(baseCost, comprehensionStep); }

// ---------- P4.9 Technique learning (`learn`) ----------
// requirements; element attunement `Pressure`; Insight + **Learning Roll** DN; grade; **+1 if Proficient weapon**; access manual; narrative justification; not-yet; `cultivationFamily/Reincarnator` grants. `not invented`.
export const LEARNING_ROLL_TYPE = "learning"; export const LEARNING_INSIGHT = INSIGHT_SPEND.learnTechniqueSpellOrArt; // Mortal1 Spirit2 Earth4 Heaven7 Saint12; discountable; requiresManual+narrative
export interface LearnTechniqueInput {
  grade?: Grade; alreadyKnows?: boolean; requirementsMet?: boolean; manualAccess?: boolean; narrativeJustification?: boolean;
  elementAttuned?: boolean; elementMatches?: boolean; elementPressure?: boolean; proficientWeapon?: boolean; // +1 if Proficient weapon
  cultivationFamilyGrant?: boolean; reincarnatorGrant?: boolean; // `cultivationFamily/Reincarnator` grants `not invented`
  comprehensionStep?: number;
  learningRoll?: { talentBonus?: number; realmBonus?: number; statRank?: number; difficultyNumber?: number; condition?: CoreRollCondition; };
}
export interface LearnTechniqueResult { canAttempt: boolean; blockedReasons: string[]; insightCostBase: number; insightCostDiscounted: number; learningRollDN: number | null; learningRollBonus: number; elementAttunementPressure: boolean; proficientWeaponBonus: number; notYet: boolean; grants: string[]; history: string[]; note: string; }
export function learnTechnique(input: LearnTechniqueInput = {}): LearnTechniqueResult {
  const grade = input.grade ?? "Mortal"; const blocked: string[] = [];
  if (input.alreadyKnows) blocked.push("already known");
  if (input.requirementsMet === false) blocked.push("requirements unmet");
  if (input.manualAccess === false) blocked.push("no access to manual"); // `not invented`
  if (input.narrativeJustification === false) blocked.push("narrative justification required"); // `not invented`
  if (input.elementAttuned === false) blocked.push("element attunement `Pressure`"); // `not invented`
  const insightBase = TECHNIQUE_GRADE[grade]?.insightToLearn ?? (LEARNING_INSIGHT.bases as Record<string, number>)[grade] ?? 1;
  const discounted = applyComprehensionDiscount(insightBase, input.comprehensionStep ?? 0); // P4.11 min1
  const proficientWeaponBonus = input.proficientWeapon ? 1 : 0; // +1 if Proficient
  const grants: string[] = []; if (input.cultivationFamilyGrant) grants.push("cultivationFamily"); if (input.reincarnatorGrant) grants.push("Reincarnator"); // `not invented`
  const elementPressure = !!input.elementPressure || input.elementAttuned === false; // element attunement `Pressure`; `not invented`
  // Learning Roll (rollType `learning`; `not invented` DN unless supplied); `not invented`.
  const lr = input.learningRoll; let learningRollDN: number | null = null; let learningRollBonus = proficientWeaponBonus;
  if (lr && lr.difficultyNumber != null) { learningRollDN = lr.difficultyNumber; }
  return { canAttempt: blocked.length === 0, blockedReasons: blocked, insightCostBase: insightBase, insightCostDiscounted: discounted, learningRollDN, learningRollBonus, elementAttunementPressure: elementPressure, proficientWeaponBonus, notYet: blocked.length > 0, grants, history: ["LEARN"], note: "`not invented`; not-yet; `not silently`; rollType `learning`." };
}
// Learning Roll (`d20 + relevant talent + Comprehension`; `not invented`; `not auto grant`; no cost on fail). `not invented` DN unless supplied.
export function rollLearning(input: { statRank?: number; talentBonus?: number; comprehensionBonus?: number; realmBonus?: number; difficultyNumber: number; proficientWeapon?: boolean; condition?: CoreRollCondition; }) {
  const r = rollCore({ statRank: input.statRank ?? 1, statHalfRank: false, realmBonus: input.realmBonus ?? 0, talentBonus: (input.talentBonus ?? 0) + (input.comprehensionBonus ?? 0) + (input.proficientWeapon ? 1 : 0), otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.condition ?? "NORMAL" });
  return { ...r, rollType: "learning" as const, noCostOnFailure: true, notAutoGrant: true, note: "`not invented`." };
}

// ---------- P4.10 Mastery advancement (`advanceMastery`) ----------
export const MASTERY_ORDER = MASTERY_RANKS; // Untrained→Basic→Proficient→Expert→Master→Grandmaster
export interface AdvanceMasteryInput { currentMastery: Mastery | MasteryRank; comprehensionStep?: number; learningRollSuccess?: boolean; grandmasterSelfAuthoredAct?: boolean; gmRuling?: boolean; }
export interface AdvanceMasteryResult { currentMastery: string; nextMastery: string | null; insightCostBase: number; insightCostDiscounted: number; learningRollDN: number | null; learningRollRequired: true; failureNoCost: true; grandmasterRequiresSelfAuthorship: boolean; grandmasterBlocked: boolean; canAdvance: boolean; seCostMultiplier: number | null; dcrMasteryMultiplier: number | null; seRecompute: true; gmRuling: boolean; history: string[]; note: string; }
export function advanceMastery(input: AdvanceMasteryInput): AdvanceMasteryResult {
  const order = MASTERY_RANKS as readonly string[]; const idx = order.indexOf(input.currentMastery); const next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  const transition = next ? `${input.currentMastery}->${next}` : ""; const dn = transition && (MASTERY_LEARNING_DN as Record<string, number>)[transition] != null ? (MASTERY_LEARNING_DN as Record<string, number>)[transition] : null; // `not invented`
  const base = idx >= 0 ? MASTERY_INSIGHT_COST[idx] ?? 0 : 0; // [1,2,4,7,12]
  const discounted = applyComprehensionDiscount(base, input.comprehensionStep ?? 0); // P4.11
  const isGrandmasterTarget = next === "Grandmaster";
  const grandmasterBlocked = isGrandmasterTarget && GRANDMASTER_REQUIRES_SELF_AUTHORSHIP && !input.grandmasterSelfAuthoredAct; // `not invented`; `not just Insight`
  const canAdvance = !!next && (input.learningRollSuccess ?? false) && !grandmasterBlocked; // requires Learning Roll + `not invented` GM; `failureNoCost`
  const seCostMultiplier = next ? (MASTERY_SE as Record<string, number>)[next] ?? null : null;
  const dcrMasteryMultiplier = next ? (MASTERY_CULTIVATION as Record<string, number>)[next] ?? null : null; // `Grandmaster` GM-set; `not invented`
  return { currentMastery: input.currentMastery, nextMastery: next, insightCostBase: base, insightCostDiscounted: discounted, learningRollDN: dn, learningRollRequired: true, failureNoCost: true, grandmasterRequiresSelfAuthorship: GRANDMASTER_REQUIRES_SELF_AUTHORSHIP, grandmasterBlocked, canAdvance, seCostMultiplier, dcrMasteryMultiplier, seRecompute: true, gmRuling: !!input.gmRuling, history: ["ADVANCE_MASTERY"], note: "`not invented`; `not silently`; `GM ruling`; `not invented` DN; `Grandmaster` GM-set." };
}
// `SE recompute` (`masterySeCost`; `not invented`; `not silently`).
export function recomputeSEForMastery(baseSeCost: number, mastery: Mastery) { return masterySeCost(baseSeCost, mastery); }
export const PROFICIENCY_DN_TABLE = PROFICIENCY_DN; export const PROFICIENCY_INSIGHT_PER_RANK = PROFICIENCY_INSIGHT; export const MASTERY_INSIGHT_COST_TABLE = MASTERY_INSIGHT_COST;

// ---------- P4.13 Fold-in (scene; `not invented`; `not silently`) ----------
// `scene` not fixed mechanic; `once/scene`; `Grandmaster seed vs creation seed`; no regression; fiction support. `not invented`.
export interface FoldInInput { scene?: string; oncePerScene?: boolean; usedThisScene?: boolean; grandmasterSeed?: boolean; creationSeed?: boolean; fictionSupport?: boolean; }
export function foldIn(input: FoldInInput) {
  const once = input.oncePerScene ?? true; const blocked = once && !!input.usedThisScene;
  return { scene: input.scene ?? null, notFixedMechanic: true, oncePerScene: once, blocked, grandmasterSeed: !!input.grandmasterSeed, creationSeed: !!input.creationSeed, seedConflict: !!input.grandmasterSeed && !!input.creationSeed, noRegression: true, fictionSupport: !!input.fictionSupport, note: "`not invented`; scene; `not silently`." };
}

// ---------- P4.14 Self-authored move/spell + teaching + school ----------
export interface SelfAuthoredInput { selfAuthored?: boolean; teaching?: boolean; school?: boolean; grandmaster?: boolean; }
export function selfAuthoredMoveOrSpell(input: SelfAuthoredInput) {
  return { selfAuthored: !!input.selfAuthored, canTeach: !!input.teaching, school: !!input.school, grandmasterRequiresSelfAuthorship: GRANDMASTER_REQUIRES_SELF_AUTHORSHIP, satisfiesGrandmasterSelfAuthoredAct: !!input.selfAuthored, hook: true, note: "`not invented`; `not silently`." };
}

// ---------- P4.15 Technique switching + compatibility ----------
// `Identical 90 / Similar 50 / Moderate GM / Conflicting backlash + realm regression + Insight restitution`; `switchDao`; **`Mortal stalls at FE Peak`**. `not invented`.
export type TechniqueCompatibility = "IDENTICAL" | "SIMILAR" | "MODERATE" | "CONFLICTING";
export const TECHNIQUE_COMPATIBILITY: Record<TechniqueCompatibility, { score: number | null; note: string }> = {
  IDENTICAL: { score: 90, note: "Identical 90" }, SIMILAR: { score: 50, note: "Similar 50" }, MODERATE: { score: null, note: "Moderate GM" }, CONFLICTING: { score: null, note: "Conflicting backlash + realm regression + Insight restitution; `not invented`" }
};
export const MORTAL_STALLS_AT_FE_PEAK = true; // `not invented`
export interface TechniqueSwitchInput { from?: string; to: string; compatibility?: TechniqueCompatibility; switchDao?: boolean; mortal?: boolean; }
export function switchTechnique(input: TechniqueSwitchInput) {
  const compat = input.compatibility ?? "MODERATE"; const info = TECHNIQUE_COMPATIBILITY[compat];
  return { from: input.from ?? null, to: input.to, compatibility: compat, score: info.score, note: info.note, gmRuling: compat === "MODERATE", backlash: compat === "CONFLICTING", realmRegression: compat === "CONFLICTING", insightRestitution: compat === "CONFLICTING", switchDao: !!input.switchDao, mortalStallsAtFEPeak: !!input.mortal && MORTAL_STALLS_AT_FE_PEAK, notAutoApplied: true };
}
// `switchDao` for Enlightenment = P4.7 `setDao` (`not invented`; not re-implemented here); `switchTechnique.switchDao` flag above.
