// P3.9 — Breakthrough / cultivation-check / tribulation / Mind-Scattering / material-check roll types (Core Rulebook Ch.3/6/7/8; Body; Cultivator's Codex; nothing invented).
// Thin wrappers over pure `rollCore`. `DN` tables only from `dn.ts`/`wealth.ts` + `roll-type.ts`; **no auto major breakthrough**; GM approval; `not invented`; `UNRESOLVED`/`GM_RULING` where source silent.
import { rollCore, type CoreRollCondition } from "./dice.js";
import { CULTIVATION_CHECK_DN } from "./dn.js";
import { CRAFTING_DN } from "../wealth/wealth.js";

// --- Cultivation check (Ch.3/8). Willpower + Realm Bonus + Cultivation talent vs DN; `not invented` DN table `CULTIVATION_CHECK_DN`. `not auto break`.
export interface CultivationCheckInput { willpowerRank: number; realmBonus: number; cultivationBonus?: number; difficultyNumber: number; condition?: CoreRollCondition; advantageSources?: string[]; pressureSources?: string[]; }
export const CULTIVATION_CHECK_DN_TABLE = CULTIVATION_CHECK_DN;
export function rollCultivationCheck(input: CultivationCheckInput) {
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.cultivationBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.condition ?? "NORMAL", advantageSources: input.advantageSources, pressureSources: input.pressureSources });
  return { ...r, rollType: "cultivation-check" as const, note: "Cultivation check; `not invented`; no automatic breakthrough." };
}

// --- Breakthrough (Ch.6/7; P3.9/P4.3/P4.4). `not auto major break`; XP toll + GM approval separate; DN minimal resources `CULTIVATION_CHECK_DN.attemptingBreakthroughMinimalResources=20`. `not invented`.
export const BREAKTHROUGH_MINIMAL_DN = CULTIVATION_CHECK_DN.attemptingBreakthroughMinimalResources; // 20
export type BreakthroughKind = "MINOR" | "MAJOR"; // `not invented`
export interface BreakthroughRollInput { willpowerRank: number; realmBonus: number; cultivationBonus?: number; difficultyNumber?: number; kind?: BreakthroughKind; condition?: CoreRollCondition; }
export function rollBreakthrough(input: BreakthroughRollInput) {
  const dn = input.difficultyNumber ?? BREAKTHROUGH_MINIMAL_DN;
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.cultivationBonus ?? 0, otherModifier: 0, difficultyNumber: dn, condition: input.condition ?? "NORMAL" });
  return { ...r, rollType: "breakthrough" as const, kind: input.kind ?? "MINOR", difficultyNumber: dn, noAutoMajorBreakthrough: true, gmApprovalRequired: true, pendingRuleApproval: true, note: "Roll is advisory; breakthrough requires XP toll + narrative + GM approval; `not invented`." };
}

// --- Tribulation (Ch.6/7; Body). narrative test + dice; **not invented**; major-breakthrough tribulation separate; GM approval; `UNRESOLVED` DN (caller/GM supplies; `not invented`).
export interface TribulationRollInput { willpowerRank: number; realmBonus: number; difficultyNumber: number; talentBonus?: number; condition?: CoreRollCondition; }
export function rollTribulation(input: TribulationRollInput) {
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.talentBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.condition ?? "NORMAL" });
  return { ...r, rollType: "tribulation" as const, noAutoMajorBreakthrough: true, gmApprovalRequired: true, source: "Core Rulebook Ch.6/7; Body; `not invented`; DN GM-set" };
}

// --- Mind-Scattering rebuilding (Body Cultivator Manual). Willpower roll; prepared/uncertain/reckless DN 12/14/16/18; −2 per prep; `not invented`.
export const MIND_SCATTERING_DN_CHOICES = [12, 14, 16, 18] as const;
export const MIND_SCATTERING_DN = { prepared: 12, uncertain: 14, reckless: 16 } as const; // registry also lists DN 18 (unnamed); use `difficultyNumber` override. `not invented`
export const MIND_SCATTERING_DN_MAX = 18;
export type MindScatteringPrep = keyof typeof MIND_SCATTERING_DN;
export const MIND_SCATTERING_PER_PREP = -2; // −2/prep
export interface MindScatteringInput { willpowerRank: number; realmBonus: number; prep?: MindScatteringPrep; prepCount?: number; difficultyNumber?: number; condition?: CoreRollCondition; }
export function rollMindScattering(input: MindScatteringInput) {
  const base = input.difficultyNumber ?? (input.prep ? MIND_SCATTERING_DN[input.prep] : MIND_SCATTERING_DN.uncertain);
  const dn = Math.max(0, base + (input.prepCount ?? 0) * MIND_SCATTERING_PER_PREP);
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: 0, otherModifier: 0, difficultyNumber: dn, condition: input.condition ?? "NORMAL" });
  return { ...r, rollType: "mind-scattering" as const, prep: input.prep ?? null, prepCount: input.prepCount ?? 0, difficultyNumber: dn, source: "Body Cultivator Manual; `not invented`" };
}

// --- Material / required-effect check (Body). Alchemy/Medicine check; grade; backlash; `not invented`. DN via `CRAFTING_DN` by grade + caller. `UNRESOLVED`.
export interface MaterialCheckInput { willpowerRank: number; realmBonus: number; talentBonus?: number; difficultyNumber?: number; grade?: number; condition?: CoreRollCondition; }
export function rollMaterialCheck(input: MaterialCheckInput) {
  const dn = input.difficultyNumber ?? (input.grade != null ? (CRAFTING_DN[Math.max(1, Math.floor(input.grade))] ?? 32) : undefined);
  if (dn === undefined) return { rollType: "material-check" as const, difficultyNumber: null, unresolved: true, note: "`not invented`; supply difficultyNumber or grade." };
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.talentBonus ?? 0, otherModifier: 0, difficultyNumber: dn, condition: input.condition ?? "NORMAL" });
  return { ...r, rollType: "material-check" as const, difficultyNumber: dn, backlashPossible: true, source: "Body Cultivator Manual; Core Ch.14; `not invented`" };
}
