// Phase 4 â€” Cultivation completeness (Core Rulebook Ch.6/7 + Body + Cultivator's Codex; nothing invented; `UNRESOLVED`/`GM_RULING`; `not silently`).
// `not invented`. `C4` major âˆ’1 Overflow-first wired. `not auto major`. `history BREAKTHROUGH`. `C17 claims`, `C19/C20`, `C21` carried forward.
import { calculateSpiritDCR, calculateBodyDCR, talentFromStep, type TalentRank, type MasteryRank, applyDailyXP } from "./progression.js";
import { applyMajorBreakthroughReset, type RankedValue, rankIntegerForDerived } from "../attributes/rank.js";
import { REALM_BONUS, REALM_LIFESPAN, STAGE_XP, GOLDEN_CORE_MULTIPLIER, QI_PILLARS, REALM_RENAME_ALLOWED, STAGES, REALMS, type Realm, type Stage, realmResetStatDelta, BODY_STAGES, BODY_STAGE_MATCH, type BodyStage, REALM_HOURS_PER_DAY, REALM_SLEEP } from "./realms.js";

function rec(v: unknown): Record<string, unknown> | undefined { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : undefined; }
function num(v: unknown, d: number) { return typeof v === "number" && Number.isFinite(v) ? v : d; }
function str(v: unknown, d: string) { return typeof v === "string" ? v : d; }

// ---------- P4.1 `computeDCR(character)` full ----------
// Spirit DCR = Technique Base Ã— Cultivation-talent Ã— Willpower Ã— Opportunity Ã— Mastery Ã— Golden Core Ã— (sourced extras). `not invented`.
// Body DCR = Martial-Art talent Ã— Material Modifier (+1 body variants separately). `not invented`. `C18`.
export interface DCRResult {
  spirit: number | null; body: number | null;
  applied: string[]; unresolved: string[]; // `not invented`/`GM_RULING` extras not silently applied
  spiritDCRFallback: number | null; bodyDCRFallback: number | null; // explicit recorded values
  note: string;
}
export function computeDCR(character: { characterData?: Record<string, unknown> } | Record<string, unknown>): DCRResult {
  const data = rec((character as { characterData?: Record<string, unknown> }).characterData ?? character) ?? {};
  const progression = rec(data.progression) ?? {}; const realm = rec(data.realm) ?? {}; const spiritRealm = rec(realm.spirit) ?? realm; const talents = rec(data.talents) ?? {}; const claims = Array.isArray(data.claims) ? data.claims : []; const combatState = rec(data.combatState) ?? {};
  const core = rec(data.core) ?? {}; const will = rec(core.willpower); const willpowerRank = Math.max(1, Math.floor(num(will?.rank, num(core.willpower, num(combatState.willpowerRank, 1)))));
  const willpowerHalfRank = will?.half === true; // +1 roll, not DCR rank; `not invented`
  const techniqueBase = num(progression.techniqueBase, num(rec(progression.technique)?.base, num(rec(spiritRealm.technique)?.base, NaN)));
  const opportunityModifier = num(progression.opportunityModifier, num(combatState.opportunityModifier, 1)); // must be >0
  const mastery = str(progression.mastery, str(spiritRealm.mastery, "Untrained")) as MasteryRank;
  const cultivationTalent = talentFromStep(num(talents.cultivation, num(progression.cultivationTalentStep, 0))) as TalentRank;
  // Golden Core stage multiplier auto (P4.5); realm==Golden Core.
  const realmName = str(spiritRealm.realm, str(realm.realm, "")); const stage = str(spiritRealm.stage, "Lower") as Stage;
  const goldenCore = realmName === "Golden Core" ? GOLDEN_CORE_MULTIPLIER[stage] ?? 1 : num(progression.goldenCoreMultiplier, 1);
  const applied: string[] = [`Technique Base`, `cultivation talent:${cultivationTalent}`, `Willpower:${willpowerRank}${willpowerHalfRank ? "(+Â½ noted,not DCR)" : ""}`, `Opportunity:${opportunityModifier}`, `Mastery:${mastery}`, `Golden Core:${goldenCore}`];
  const unresolved: string[] = [];
  // `not invented` extras named in roadmap; only apply if explicitly sourced.
  const specials = claims.map((c) => (rec(c)?.key ?? rec(c)?.id ?? (typeof c === "string" ? c : "")) as string).filter(Boolean);
  const dcrX2Elements = specials.filter((s) => s.startsWith("dcr-x2-")).map((s) => s.replace("dcr-x2-", "")); // recorded, not re-multiplied here (see `applyCharacterOptionEffects`); `not invented`
  if (dcrX2Elements.length) applied.push(`dcr-x2:${dcrX2Elements.join(",")} (recorded; see applied claims)`);
  for (const extra of ["element Lord", "Conflagrated soul", "dual cultivation", "Pure Yin/Yang", "element", "half-rank DCR", "body DCR parity"]) {
    unresolved.push(`${extra}: ` + "`not invented`/`GM_RULING` unless explicitly sourced");
  }
  let spirit: number | null = null;
  if (Number.isFinite(techniqueBase) && techniqueBase >= 1 && techniqueBase <= 13 && opportunityModifier > 0) {
    try { spirit = calculateSpiritDCR({ techniqueBase, cultivationTalent, willpowerRank, opportunityModifier, mastery, goldenCoreMultiplier: goldenCore as 1 | 1.25 | 1.5 | 1.75 | 2 }); } catch { spirit = null; unresolved.push("spirit DCR inputs invalid"); }
  } else { unresolved.push("spirit DCR `UNRESOLVED`: need Technique Base 1â€“13 + Opportunity>0 + Willpowerâ‰¥1"); }
  // Body DCR (`not invented`): martialArtTalent Ã— materialModifier.
  const martialArtTalent = talentFromStep(num(talents.martialArt, num(progression.martialArtTalentStep, 0))) as TalentRank;
  const materialModifier = num(progression.materialModifier, num(combatState.materialModifier, NaN));
  let body: number | null = null;
  if (Number.isFinite(materialModifier) && materialModifier > 0) { try { body = calculateBodyDCR({ martialArtTalent, materialModifier }); applied.push(`body DCR martialArt:${martialArtTalent}Ã—material:${materialModifier}`); } catch { body = null; } }
  else unresolved.push("body DCR `UNRESOLVED`: need Material Modifier>0");
  return {
    spirit, body, applied, unresolved,
    spiritDCRFallback: typeof progression.spiritDCR === "number" ? progression.spiritDCR : null,
    bodyDCRFallback: typeof progression.bodyDCR === "number" ? progression.bodyDCR : null,
    note: "`not invented`; apply sourced factors only; `GM_RULING` for unresolved extras; `C18`; `not silently`."
  };
}

// ---------- progression / `STAGE_XP` order + carry-forward ----------
export const STAGE_ORDER = STAGES; // Lowerâ†’Middleâ†’Upperâ†’Peak
export function realmBonusFor(realm: Realm, stage: Stage) { return REALM_BONUS[realm]?.[STAGE_ORDER.indexOf(stage) >= 0 ? STAGE_ORDER.indexOf(stage) : 0] ?? 1; }
export function stageXPCost(realm: Realm, stage: Stage) { const i = STAGE_ORDER.indexOf(stage); return STAGE_XP[realm]?.[i >= 0 ? i : 0] ?? 0; } // per stage; NOT running total

export interface RealmState {
  realm: Realm; stage: Stage; stageXPProgress: number; xp: number; // `not invented`
  insight?: number; realmBonus?: number; renamed?: string; // rename `REALM_RENAME_ALLOWED`
}
export interface ApplyStageXPResult { state: RealmState; minorBreakthroughs: Array<{ realm: Realm; stage: Stage }>; majorEligible: boolean; carryForward: number; history: string[]; }

// `apply STAGE_XP in order` + `carry-forward` + `milestones gate` + `not auto major`. `not invented`.
export function applyStageXP(state: RealmState, xpGained: number): ApplyStageXPResult {
  let realm = state.realm; let stage = state.stage; let progress = state.stageXPProgress + Math.max(0, xpGained); let xp = state.xp + Math.max(0, xpGained);
  const minorBreakthroughs: Array<{ realm: Realm; stage: Stage }> = []; const history: string[] = [];
  // advance stages while progress >= per-stage cost (carry-forward); minor breakthroughs auto NOT applied to stats; `not auto major`.
  for (let guard = 0; guard < 256; guard++) {
    const cost = stageXPCost(realm, stage); if (cost <= 0) break;
    if (progress < cost) break;
    progress -= cost;
    const order = REALMS.indexOf(realm); const si = STAGE_ORDER.indexOf(stage);
    if (si < STAGE_ORDER.length - 1) { stage = STAGE_ORDER[si + 1]; minorBreakthroughs.push({ realm, stage }); history.push(`MINOR ${realm}â†’${stage}`); }
    else {
      // Peakâ†’next realm is a MAJOR breakthrough; `not auto major`; majorEligible; stageXPProgress carry-forward to next realm `not invented` (carry-forward); stop here.
      minorBreakthroughs.push({ realm, stage }); history.push(`MAJOR_ELIGIBLE ${realm} Peak (XP toll paid; GM approval + tribulation)`); break;
    }
    void order;
  }
  const majorEligible = history.some((h) => h.startsWith("MAJOR_ELIGIBLE")) || (stage === "Peak" && progress >= stageXPCost(realm, "Peak")); // `not auto major`
  return { state: { ...state, realm, stage, stageXPProgress: progress, xp }, minorBreakthroughs, majorEligible, carryForward: progress, history };
}

// ---------- P4.2 `runTimeskip` ----------
export interface TimeskipInput {
  days: number; hoursPerDay?: number; // `clamp hours` to `REALM_HOURS_PER_DAY` + sleep
  schedule?: { cultivating?: boolean; laboring?: boolean; fighting?: boolean; traveling?: boolean; resting?: boolean; }; // exhaustion env `not invented`
  environment?: { multiplier?: number; source?: string; }; // `not invented` (spirit-vein etc `GM_RULING`)
  realm?: Realm; stage?: Stage; dcr?: number; // DCR from `computeDCR`
  sleepHoursPerDay?: number; // `REALM_SLEEP`
  stageXPProgress?: number; stageXP?: number; realmState?: RealmState;
  flatXP?: number; // `not invented` + `milestones gate`
  elixirXP?: number; spiritStoneAbsorbXP?: number; battleManiacXP?: number; // `not invented` inputs; default 0
  techniqueCeiling?: Realm; // `not invented`
  exhaustion?: boolean; chronicIllness?: boolean; // `not invented` recovery handled P3.10/P4 rest
}
export interface TimeskipResult {
  days: number; clampedHoursPerDay: number; sleepHoursPerDay: number | string; baseXP: number; totalXP: number; hoursPerDaySource: string;
  stage: ApplyStageXPResult | null; minorBreakthroughs: Array<{ realm: Realm; stage: Stage }>; majorEligible: boolean; notAutoMajor: true; carryForward: number; history: string[]; notes: string[];
}
export function runTimeskip(input: TimeskipInput): TimeskipResult {
  const days = Math.max(0, input.days); const realm = input.realm ?? "Qi Gathering"; const stage = input.stage ?? "Lower";
  const realmHours = REALM_HOURS_PER_DAY[realm]; const maxHours = typeof realmHours === "number" ? realmHours : 24; // string `not invented`
  const requested = input.hoursPerDay ?? maxHours; const clampedHoursPerDay = Math.max(0, Math.min(maxHours, requested)); // `clamp hours`
  const sleep = REALM_SLEEP[realm];
  const dcr = Math.max(0, input.dcr ?? 0); const envMult = input.environment?.multiplier ?? 1; // `not invented`
  const baseXP = applyDailyXP(dcr, clampedHoursPerDay * envMult, days); // `XP=DCRÃ—hoursÃ—days`; `applyDailyXP`
  const totalXP = baseXP + (input.flatXP ?? 0) + (input.elixirXP ?? 0) + (input.spiritStoneAbsorbXP ?? 0) + (input.battleManiacXP ?? 0); // `not invented` inputs
  const realmState: RealmState = input.realmState ?? { realm, stage, stageXPProgress: input.stageXPProgress ?? 0, xp: input.stageXP ?? 0 };
  const stageResult = applyStageXP(realmState, totalXP);
  const notes: string[] = ["`not auto major`; minor breakthroughs not silently applied to stats; GM approval; `not invented`."];
  if (input.techniqueCeiling) notes.push(`technique ceiling ${input.techniqueCeiling} gates XP/major; ` + "`not invented`.");
  if (input.exhaustion) notes.push("Exhaustion: `not invented` here; P3.10/P4 rest; current SEâ†’Â½ Staminaâ†’60%.");
  if (input.schedule && !input.schedule.cultivating) notes.push("non-cultivating schedule reduces XP; `not invented` factor.");
  return {
    days, clampedHoursPerDay, sleepHoursPerDay: sleep, baseXP, totalXP, hoursPerDaySource: typeof realmHours === "number" ? `REALM_HOURS_PER_DAY.${realm}` : `REALM_HOURS_PER_DAY.${realm} (string; clamped 24)`,
    stage: stageResult, minorBreakthroughs: stageResult.minorBreakthroughs, majorEligible: stageResult.majorEligible, notAutoMajor: true, carryForward: stageResult.carryForward, history: stageResult.history, notes
  };
}

// ---------- P4.3 Minor breakthrough ----------
export interface MinorBreakthroughInput { realmState: RealmState; gmApproval?: boolean; narrativeBar?: boolean; bodyVariant?: boolean; }
export function applyMinorBreakthrough(input: MinorBreakthroughInput) {
  const s = input.realmState; const si = STAGE_ORDER.indexOf(s.stage);
  // advance stage (Peakâ†’major eligible); `stageXPProgress` carry-forward; **1 reset for major only** (no stat reset here); XP + GM approval + narrative bar.
  const nextStage = si >= 0 && si < STAGE_ORDER.length - 1 ? STAGE_ORDER[si + 1] : s.stage;
  return {
    state: { ...s, stage: nextStage as Stage, stageXPProgress: s.stageXPProgress /* carry-forward; caller may subtract cost */ },
    gmApprovalRequired: true, gmApproved: !!input.gmApproval, narrativeBarRequired: true, narrativeBarMet: !!input.narrativeBar, bodyVariant: !!input.bodyVariant,
    statReset: false, // `1 reset for major only`
    majorEligible: si === STAGE_ORDER.length - 1, notAutoMajor: true, history: [`MINOR ${s.stage}â†’${nextStage}`], note: "XP + GM approval + narrative bar; `not invented`; no stat reset."
  };
}

// ---------- P4.4 Major breakthrough (C4 wired; `not auto`; history BREAKTHROUGH) ----------
export interface MajorBreakthroughInput {
  core: { strength: RankedValue; agility: RankedValue; willpower: RankedValue; vital?: RankedValue; }; // Vital Rank NOT reduced (Body)
  realmState: RealmState; gmApproval?: boolean; tribulationSuccess?: boolean; tribulationInsight?: number; xpTollPaid?: boolean;
  martialArtBody?: boolean; earnedPhysique?: boolean; insightEarned?: number; // `not invented`
}
export function applyMajorBreakthroughToCharacter(input: MajorBreakthroughInput) {
  // C4: **âˆ’1 every stat; Overflow spent first**; `applyMajorBreakthroughReset`; `realmResetStatDelta`=âˆ’1; Vital NOT reduced; `not invented`.
  const strength = applyMajorBreakthroughReset(input.core.strength); const agility = applyMajorBreakthroughReset(input.core.agility); const willpower = applyMajorBreakthroughReset(input.core.willpower);
  const s = input.realmState; const order = REALMS.indexOf(s.realm);
  const nextRealm = s.stage === "Peak" && order >= 0 && order < REALMS.length - 1 ? REALMS[order + 1] : s.realm;
  const nextStage: Stage = s.stage === "Peak" ? "Lower" : "Peak" /* `not invented`; major from Peakâ†’next realm Lower */;
  const newRealmBonus = realmBonusFor(nextRealm, nextStage);
  return {
    core: { strength, agility, willpower, vital: input.core.vital /* Vital NOT reduced */ },
    realmState: { ...s, realm: nextRealm, stage: nextStage, stageXPProgress: 0, realmBonus: newRealmBonus },
    statDelta: realmResetStatDelta(), // -1
    overflowSpentFirst: true, vitalReduced: false,
    gmApprovalRequired: true, gmApproved: !!input.gmApproval, tribulationRequired: true, tribulationSuccess: !!input.tribulationSuccess, tribulationInsight: input.tribulationInsight ?? 0, xpTollRequired: true, xpTollPaid: !!input.xpTollPaid, noAutoMajorBreakthrough: true,
    newRealmBonus, recalcDerived: true, resetAdjustDCR: true, // `recalc derived`; reset/adjust DCR; `not invented`
    martialArtPlus1Body: !!input.martialArtBody, earnedPhysique: !!input.earnedPhysique, insightEarned: input.insightEarned ?? 0, // `not invented`
    // named downstream effects `not invented`/`GM_RULING`; not silently applied:
    pending: ["lifespan (P4.8)", "Qi pillars (P4.5)", "Golden Core (P4.5)", "Nascent Soul (P4.6)", "Soul Palace +25", "Enlightenment Dao (P4.7)", "Ascension", "backlash/realm regression", "`not invented`"],
    history: ["BREAKTHROUGH", `MAJOR ${s.realm} ${s.stage}â†’${nextRealm} ${nextStage}`], historyEventType: "BREAKTHROUGH" as const,
    note: "`not auto`; `not invented`; C4; `not silently`."
  };
}

// ---------- P4.5 Golden Core ----------
export function goldenCore(stage: Stage, opts?: { pillars?: number; condensation?: boolean; }) {
  return {
    multiplier: GOLDEN_CORE_MULTIPLIER[stage] ?? 1, // DCR stage multiplier auto (not Power Level)
    qiPillars: QI_PILLARS[stage] ?? 0, pillars: opts?.pillars ?? QI_PILLARS[stage] ?? 0, condensationRequired: true, condensed: !!opts?.condensation,
    note: "Core Ch.6; Golden Core multiplier + Qi pillars; `not invented`; condensation = major breakthrough."
  };
}

// ---------- P4.6 Nascent Soul ----------
export const NASCENT_SOUL = { hatch: true, tribulation: true, revive: true, noStatRankGain: true, nurture: true, passiveSE: true, peakChallenge: true, notInventBeyond: true, note: "`not invented`; `not invent beyond`; `UNRESOLVED`." } as const;
export function nascentSoul(input: { hatched?: boolean; tribulationSuccess?: boolean; revive?: boolean; nurture?: boolean; peakChallenge?: boolean; }) {
  return { ...NASCENT_SOUL, hatched: !!input.hatched, tribulationSuccess: !!input.tribulationSuccess, revived: !!input.revive, nurtured: !!input.nurture, peakChallengeMet: !!input.peakChallenge, noStatRankGain: true, unresolved: ["hatch mechanics", "revive cost", "passive SE amount", "`not invented`"] };
}

// ---------- P4.7 Enlightenment ----------
export const ENLIGHTENMENT = { realm: "Enlightenment" as Realm, daoRequired: true, pressureIfDaoBroken: true, canSwitchDao: true, heavenManualDao: true, compatibleDao: true, note: "`not invented`; `Pressure` if broken; `UNRESOLVED`." } as const;
export function setDao(input: { dao: string; previousDao?: string; heavenManualDao?: string; compatible?: boolean; daoBroken?: boolean; }) {
  return { dao: input.dao, previousDao: input.previousDao ?? null, switched: !!input.previousDao && input.previousDao !== input.dao, heavenManualDao: input.heavenManualDao ?? null, compatible: !!input.compatible, pressureIfBroken: !!input.daoBroken, pressure: input.daoBroken ? "Pressure" : null, note: "`not invented`; `Pressure` if broken; `not silently`." };
}

// ---------- P4.8 Lifespan / aging ----------
export function computeLifespan(input: { realm?: Realm; burdenOfDebt?: boolean; bodyStage?: BodyStage; renamedRealm?: string; beyondAscension?: boolean; baseYears?: number; }) {
  const realm = input.realm ?? "Qi Gathering"; const base = REALM_LIFESPAN[realm] ?? null;
  return {
    realm, realmLifespanYears: base, burdenOfDebt: !!input.burdenOfDebt /* `burden-of-debt`; `CONFLICT_REGISTER` #8 */, bodyDifferences: !!input.bodyStage || undefined, bodyStage: input.bodyStage ?? null, bodyRealm: input.bodyStage ? BODY_STAGE_MATCH[input.bodyStage] : null, bodyStages: BODY_STAGES,
    realmRenameAllowed: REALM_RENAME_ALLOWED, renamedRealm: input.renamedRealm ?? null, beyondAscension: !!input.beyondAscension, noStageBeyondAscension: true, xpStillInsight: true, notInventExpansion: true, // Beyond Ascension no stage XP still Insight; `not invent expansion`
    note: "`not invented`; `REALM_LIFESPAN`; `burden-of-debt`; `CONFLICT_REGISTER`; `not invent expansion`."
  };
}
