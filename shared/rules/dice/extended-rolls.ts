// P3.1-P3.8 — Core Roll completeness (Core Rulebook Ch.2 + Ch.3 + Ch.10 + Ch.12 + Ch.13; nothing invented).
// Keep `rollCore` pure; server-authoritative; persisted; `DN` not auto-forced; `not invented`. All numbers from `dn.ts`/`dice.ts`/`wealth.ts`.
import { rollCore, resolveContestedCoreRoll, type CoreRollCondition, type CoreRollInput, type ContestedCoreRollOutcome } from "./dice.js";
import {
  WEAK_POINT_DN, WEAK_POINT_CAP, WEAK_POINT_BONUS, type Degree,
  DN_PRESETS, DN_EASY, DN_MODERATE, DN_HARD, DN_VERY_HARD, DN_EXTREME, DN_NEAR_IMPOSSIBLE, DN_MYTHIC,
  STAT_TALENT_PAIRINGS, CULTIVATION_CHECK_DN, SOCIAL_DN, KNOWLEDGE_DN, RESOLVE_DN,
  HORDE_LEVERS, HORDE_SCALE_DEGREE, HORDE_SCALE_STRIKE, HORDE_BREAK_BASE, HORDE_BREAK_MAX,
  HORDE_MOMENTUM_FACTOR, HORDE_ARMORED_SEVERITY_STEP, HORDE_TRAITS, THREAT_TIERS
} from "./dn.js";
import { CRAFTING_DN } from "../wealth/wealth.js";

function baseModifier(m: { statRank: number; statOverflow?: number; statHalfRank?: boolean; realmBonus: number; talentBonus?: number; talentHalfRank?: boolean; otherModifier?: number }) {
  return m.statRank + (m.statOverflow ?? 0) + (m.statHalfRank ? 1 : 0) + m.realmBonus + (m.talentBonus ?? 0) + (m.talentHalfRank ? 1 : 0) + (m.otherModifier ?? 0);
}

export type RollInput = Omit<CoreRollInput, "difficultyNumber" | "condition"> & { condition?: CoreRollCondition; advantageSources?: string[]; pressureSources?: string[] };

// --- P3.1 Contested Roll (Ch.2). both roll; higher total wins; tie→higher realm→defender. `not a DN`. advantage/pressure per side + cancel.
export interface ContestedRollInput { attacker: RollInput; defender: RollInput; difficultyNumber?: number; attackerRealmBonus?: number; defenderRealmBonus?: number; }
export interface ContestedRollResult { attacker: ReturnType<typeof rollCore>; defender: ReturnType<typeof rollCore>; outcome: ContestedCoreRollOutcome; }
export function rollContested(input: ContestedRollInput): ContestedRollResult {
  const a = rollCore({ ...input.attacker, difficultyNumber: 0, condition: input.attacker.condition ?? "NORMAL" } as CoreRollInput);
  const d = rollCore({ ...input.defender, difficultyNumber: 0, condition: input.defender.condition ?? "NORMAL" } as CoreRollInput);
  const outcome = resolveContestedCoreRoll(a.total, d.total, input.attackerRealmBonus ?? input.attacker.realmBonus, input.defenderRealmBonus ?? input.defender.realmBonus);
  return { attacker: a, defender: d, outcome };
}

// --- P3.2 Assisted Roll (Ch.2). one leader rolls; +1/helper (relevant ability + moment), max +3; helper≥leader→Advantage.
export interface AssistedRollInput { leader: RollInput; difficultyNumber: number; helpers?: Array<{ modifier: number; relevantAbility?: boolean; canManageAlone?: boolean }>; }
export const ASSISTED_MAX_BONUS = 3; // +1/helper max +3
export function rollAssisted(input: AssistedRollInput) {
  const helpers = (input.helpers ?? []).filter((h) => h.relevantAbility !== false);
  const advantage = helpers.some((h) => h.canManageAlone || h.modifier >= baseModifier(input.leader));
  const assistBonus = advantage ? 0 : Math.min(ASSISTED_MAX_BONUS, helpers.length); // Advantage instead if helper can manage alone
  const leaderMod = baseModifier(input.leader) + assistBonus;
  const condition: CoreRollCondition = advantage ? "ADVANTAGE" : input.leader.condition ?? "NORMAL";
  return { ...rollCore({ ...input.leader, otherModifier: (input.leader.otherModifier ?? 0) + assistBonus, difficultyNumber: input.difficultyNumber, condition } as CoreRollInput), assistBonus, advantage, helperCount: helpers.length, leaderModifier: leaderMod };
}

// --- P3.3 Group Roll (Ch.2). everyone rolls; ≥half succeed round up; any Complication→group Complication. `not invented`.
export interface GroupRollInput { participants: Array<RollInput & { difficultyNumber: number }>; }
export function rollGroup(input: GroupRollInput) {
  const results = input.participants.map((p) => rollCore(p as CoreRollInput));
  const n = results.length;
  const succeeded = results.filter((r) => r.margin >= 0).length;
  const needed = Math.ceil(n / 2); // round up for odd
  const anyComplication = results.some((r) => r.degree === "COMPLICATION");
  const groupSuccess = succeeded >= needed && !anyComplication;
  return { results, participantCount: n, succeeded, needed, anyComplication, groupSuccess, complication: anyComplication };
}

// --- P3.4 Resolve Roll (Ch.2). d20 + Willpower + Realm vs DN 8/12/16/20 by choice cost; `not to override players`. NPC use. `not invented`.
export interface ResolveRollInput { willpowerRank: number; willpowerHalfRank?: boolean; realmBonus: number; difficultyNumber: number; advantageSources?: string[]; pressureSources?: string[]; condition?: CoreRollCondition; talentBonus?: number; }
export const RESOLVE_DN_CHOICES = RESOLVE_DN; // [8,12,16,20]
export function rollResolve(input: ResolveRollInput) {
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: input.willpowerHalfRank ?? false, realmBonus: input.realmBonus, talentBonus: input.talentBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.condition ?? "NORMAL", advantageSources: input.advantageSources, pressureSources: input.pressureSources });
  return { ...r, resolve: true, note: "The GM never uses a Resolve Roll to overrule a player's decision for their own character." };
}

// --- P3.5 Weak Point call (Ch.12). Core Roll (Willpower+Realm+Comprehension) DN12; degree→+2/+3/+4/−2; cap+4; one call; `not invented`.
export interface WeakPointInput { willpowerRank: number; realmBonus: number; comprehensionBonus?: number; condition?: CoreRollCondition; }
export function rollWeakPoint(input: WeakPointInput) {
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.comprehensionBonus ?? 0, otherModifier: 0, difficultyNumber: WEAK_POINT_DN, condition: input.condition ?? "NORMAL" });
  const degree = r.degree as Degree;
  const bonus = WEAK_POINT_BONUS[degree] ?? 0;
  return { ...r, weakPointBonus: Math.max(-2, Math.min(WEAK_POINT_CAP, bonus)), cap: WEAK_POINT_CAP, appliesToAllyNextExchange: true };
}

// --- P3.6 Server-side DN suggestions + stat+talent pairings + tables (not forced; `not invented`; GM). `suggestDifficultyNumber`.
export type DifficultyContext =
  | "commonKnowledge" | "specializedLore" | "rareOrGuardedLore" | "secretKnowledge" | "forbiddenOrLostKnowledge" // knowledge
  | "trivialFavor" | "costsTargetSomethingReal" | "endangersOrRuins" | string; // social adjust etc; `not invented`
export interface DnSuggestion { difficultyNumber: number | null; basis: string; notForced: true; gmRuling?: boolean; source: string; }
export const DN_QUICK = { easy: DN_EASY, moderate: DN_MODERATE, hard: DN_HARD, veryHard: DN_VERY_HARD, extreme: DN_EXTREME, nearImpossible: DN_NEAR_IMPOSSIBLE, mythic: DN_MYTHIC };
export function suggestDifficultyNumber(input: { preset?: keyof typeof DN_QUICK; table?: "SOCIAL" | "KNOWLEDGE" | "CULTIVATION" | "CRAFTING"; key?: string; socialBase?: keyof typeof SOCIAL_DN | string; socialAdjust?: number; targetRealmBonus?: number; craftingGrade?: number; trivialOrFictionSettles?: boolean }): DnSuggestion {
  if (input.trivialOrFictionSettles) return { difficultyNumber: null, basis: "No roll when trivial/fiction settles (P3.11).", notForced: true, source: "Core Rulebook Ch.2" };
  if (input.table === "KNOWLEDGE") { const dn = (KNOWLEDGE_DN as Record<string, number>)[input.key ?? input.socialBase ?? "commonKnowledge"]; return { difficultyNumber: dn ?? null, basis: `KNOWLEDGE_DN.${input.key ?? input.socialBase}`, notForced: true, gmRuling: dn === undefined, source: "Core Rulebook Ch.3" }; }
  if (input.table === "SOCIAL") { const base = (SOCIAL_DN as Record<string, number>)[input.socialBase ?? "Neutral"] ?? 12; const dn = base + (input.socialAdjust ?? 0) + (input.targetRealmBonus ?? 0); return { difficultyNumber: dn, basis: `SOCIAL_DN.${input.socialBase ?? "Neutral"}+adjust+targetRealm`, notForced: true, source: "Core Rulebook Ch.3" }; }
  if (input.table === "CULTIVATION") { const dn = (CULTIVATION_CHECK_DN as Record<string, number>)[input.key ?? "meditatingNoisyHostile"]; return { difficultyNumber: dn ?? null, basis: `CULTIVATION_CHECK_DN.${input.key}`, notForced: true, gmRuling: dn === undefined, source: "Core Rulebook Ch.3/8" }; }
  if (input.table === "CRAFTING") { return { difficultyNumber: input.craftingGrade != null ? (CRAFTING_DN[Math.max(1, Math.floor(input.craftingGrade))] ?? 32) : null, basis: "CRAFTING_DN by grade", notForced: true, source: "Core Rulebook Ch.3/14; P1.6" }; }
  if (input.preset) return { difficultyNumber: DN_QUICK[input.preset], basis: `DN preset ${String(input.preset)}`, notForced: true, source: "Core Rulebook Ch.2/Appendix A" };
  return { difficultyNumber: null, basis: "No suggestion; GM sets DN.", notForced: true, gmRuling: true, source: "Core Rulebook Ch.2" };
}
export { DN_PRESETS, STAT_TALENT_PAIRINGS, CULTIVATION_CHECK_DN, SOCIAL_DN, KNOWLEDGE_DN, RESOLVE_DN };

// --- P3.7 Horde levers + read + break helpers (Ch.13). `not invented`. (momentum ×1.3; armored severity step; break 25 base,+5/setback,+10 terrifying,max50; scale %.)
export const HORDE_LEVERS_LIST = HORDE_LEVERS;
export type HordeLever = typeof HORDE_LEVERS[number];
export function hordeLeverRoll(lever: HordeLever, input: { statRank: number; realmBonus: number; talentBonus?: number; difficultyNumber: number; scale?: string; advantageSources?: string[]; pressureSources?: string[] }) {
  const r = rollCore({ statRank: input.statRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.talentBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: "NORMAL", advantageSources: input.advantageSources, pressureSources: input.pressureSources });
  return { ...r, lever, scale: input.scale, note: "Ch.13 5 levers + scale×degree; `not invented`." };
}
export function readHorde(input: { willpowerRank: number; realmBonus: number; comprehensionBonus?: number; difficultyNumber: number; condition?: CoreRollCondition }) {
  const r = rollCore({ statRank: input.willpowerRank, statHalfRank: false, realmBonus: input.realmBonus, talentBonus: input.comprehensionBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.condition ?? "NORMAL" });
  const scaleFactor = HORDE_SCALE_DEGREE[r.degree as Degree] ?? 0;
  return { ...r, scaleFactor, scaleStrike: HORDE_SCALE_STRIKE, note: "Ch.13 read horde; `not invented`; caller supplies DN." };
}
export function hordeBreakThreshold(input: { base?: number; setbacks?: number; terrifying?: boolean; traitReplacesBase?: number }) {
  const base = input.traitReplacesBase ?? input.base ?? HORDE_BREAK_BASE; // trait replaces base; `not invented`
  return Math.min(HORDE_BREAK_MAX, base + 5 * (input.setbacks ?? 0) + (input.terrifying ? 10 : 0)); // +5/setback +10 terrifying, max50
}
export const HORDE_MOMENTUM = HORDE_MOMENTUM_FACTOR; export const HORDE_ARMORED_STEP = HORDE_ARMORED_SEVERITY_STEP; export const HORDE_TRAIT_LIST = HORDE_TRAITS; export const THREAT_TIER_LIST = THREAT_TIERS;

// --- P3.8 Spell Combination (Ch.10). DN16-24; lead rolls d20+SE Control+Comprehension; double SE; +2–+4 PL above sum; degrees; `not invented`. (exact per-degree PL/effect = book Ch.10; not re-mapped.)
export interface SpellCombinationInput { leadCaster: { spiritEnergyControl: number; comprehensionBonus?: number; condition?: CoreRollCondition }; difficultyNumber: number; casterCount?: number; }
export const SPELL_COMBINATION_DN_RANGE = [16, 24] as const; export const SPELL_COMBINATION_PL_BONUS_RANGE = [2, 4] as const; export const SPELL_COMBINATION_SE_MULTIPLIER = 2; // double SE per caster
export function rollSpellCombination(input: SpellCombinationInput) {
  const r = rollCore({ statRank: input.leadCaster.spiritEnergyControl, statHalfRank: false, realmBonus: 0, talentBonus: input.leadCaster.comprehensionBonus ?? 0, otherModifier: 0, difficultyNumber: input.difficultyNumber, condition: input.leadCaster.condition ?? "NORMAL" });
  return { ...r, casterCount: input.casterCount ?? 1, plBonusAboveSumRange: SPELL_COMBINATION_PL_BONUS_RANGE, seCostMultiplierPerCaster: SPELL_COMBINATION_SE_MULTIPLIER, note: "Core Ch.10 combination; +2–+4 PL above sum by degree; `not invented`; double SE." };
}
