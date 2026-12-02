// P1.17 / P1.18 — server-authoritative derivation (C18). `not invented`. `not trust browser dice/totals`.
// `resolveRollInputs(character, intent)`, `resolveCombatant(...)`, `recomputeDerived`. `characterId` verified + owned by caller (server).
// If a canonical `characterData` is present, server-derived values are applied; otherwise transitional client-supplied validated
// modifiers are used (existing behaviour; canonical-only tightening = later). `C18` flagged; `not invented`.

import type { CharacterData } from "../schemas/character.js";
import { calculateCharacterCreation } from "./character/character-calculations.js";
import { REALM_BONUS, type Realm, type Stage } from "./cultivation/realms.js";

export interface CharacterLike { characterData: CharacterData | Record<string, unknown>; }
export interface CoreRollIntent {
  stat: "strength" | "agility" | "willpower"; statRank: number; statOverflow?: number; statHalfRank?: boolean;
  realmBonus: number; talentBonus: number; talentHalfRank?: boolean; otherModifier?: number; condition?: string;
  advantageSources?: string[]; pressureSources?: string[]; difficultyNumber?: number;
}
export interface CombatantIntent {
  name: string; statRank: number; statOverflow?: number; realmBonus: number; percentageBonuses?: Array<{ source: string; percent: number }>;
  multipliers?: Array<{ source: string; multiplier: number }>; flatModifier: number; attackSpeedRank: number; damageRank: number; condition?: string;
  advantageSources?: string[]; pressureSources?: string[]; element?: string;
}

function num(v: unknown, fallback: number) { return typeof v === "number" && Number.isFinite(v) ? v : fallback; }
function rec(v: unknown): Record<string, unknown> | undefined { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : undefined; }

/** Realm Bonus from canonical `realm`, else transitional client value. `REALM_BONUS`; not invented. */
export function realmBonusFrom(characterData: CharacterData | Record<string, unknown> | undefined, fallback: number): number {
  const realm = rec((characterData as Record<string, unknown> | undefined)?.realm);
  if (!realm) return fallback;
  const spirit = rec(realm.spirit) ?? realm;
  const stage = (typeof spirit.stage === "string" ? spirit.stage : "Lower") as Stage;
  const name = (typeof spirit.realm === "string" ? spirit.realm : typeof realm.realm === "string" ? realm.realm : undefined) as Realm | undefined;
  if (name && REALM_BONUS[name]) return REALM_BONUS[name][["Lower", "Middle", "Upper", "Peak"].indexOf(stage) >= 0 ? ["Lower", "Middle", "Upper", "Peak"].indexOf(stage) : 0];
  if (typeof realm.realmBonus === "number") return realm.realmBonus;
  return fallback;
}

/** Core-attribute rank (+½/overflow) from canonical `core`, else intent. `not invented`. */
function coreRanked(characterData: CharacterData | Record<string, unknown> | undefined, attribute: string, intentRank: number, intentOverflow: number, intentHalf: boolean) {
  const core = rec((characterData as Record<string, unknown> | undefined)?.core);
  const v = rec(core?.[attribute]);
  if (v && typeof v.rank === "number") {
    return { rank: Math.max(1, Math.floor(v.rank)), half: v.half === true || intentHalf, overflow: Math.max(0, Math.floor(num(v.overflow, 0))) };
  }
  // numeric shorthand in `core`
  if (core && typeof core[attribute] === "number") {
    const val = core[attribute] as number; const floor = Math.floor(val);
    return { rank: Math.max(1, floor), half: val - floor >= 0.5 || intentHalf, overflow: Math.max(0, floor - 7) };
  }
  return { rank: Math.max(1, intentRank), half: intentHalf, overflow: Math.max(0, intentOverflow) };
}

/** P1.17 `resolveRollInputs(character, intent)`. `characterId` ownership verified by caller. */
export function resolveRollInputs(character: CharacterLike | null, intent: CoreRollIntent) {
  const data = character?.characterData;
  const core = coreRanked(data, intent.stat, intent.statRank, intent.statOverflow ?? 0, intent.statHalfRank ?? false);
  // Talent from canonical `talents`, else transitional intent. `martialArt` body notes separate; `not invented`.
  const talents = rec((data as Record<string, unknown> | undefined)?.talents);
  const talentRank = talents && typeof talents[intent.stat] === "number" ? talents[intent.stat] as number : undefined;
  const canonicalTalentBonus = talentRank != null ? Math.max(0, Math.min(8, Math.floor(talentRank))) : intent.talentBonus;
  return {
    stat: intent.stat,
    statRank: core.rank,
    statOverflow: core.overflow,
    statHalfRank: core.half,
    realmBonus: realmBonusFrom(data, intent.realmBonus),
    talentBonus: canonicalTalentBonus,
    talentHalfRank: intent.talentHalfRank ?? false,
    otherModifier: intent.otherModifier ?? 0,
    difficultyNumber: intent.difficultyNumber ?? 12,
    condition: intent.condition ?? "NORMAL",
    advantageSources: intent.advantageSources ?? [],
    pressureSources: intent.pressureSources ?? [],
    // server-generated; `not trust client totals`
    notTrustedClientTotals: true
  };
}

/** P1.17 `resolveCombatant(character, side)`. `not invented`. */
export function resolveCombatant(character: CharacterLike | null, side: CombatantIntent): CombatantIntent {
  const data = character?.characterData;
  const core = rec((data as Record<string, unknown> | undefined)?.core);
  // relevant stat is caller-chosen; `combat-clash` `statRank`... `not trust`. Use canonical if present else intent.
  const strength = coreRanked(data, "strength", side.statRank, side.statOverflow ?? 0, false);
  const agility = coreRanked(data, "agility", side.attackSpeedRank, 0, false);
  const combatState = rec((data as Record<string, unknown> | undefined)?.combatState);
  return {
    ...side,
    statRank: strength.rank, statOverflow: strength.overflow,
    realmBonus: realmBonusFrom(data, side.realmBonus),
    attackSpeedRank: typeof combatState?.attackSpeedRank === "number" ? combatState.attackSpeedRank : agility.rank,
    damageRank: typeof combatState?.damageRank === "number" ? combatState.damageRank : strength.rank, // `not trust`; PL physical=S / SE=control
  };
}

/** P1.18 recompute `derived` server-side from canonical data. `not trust client totals`. */
export function recomputeDerived(characterData: CharacterData | Record<string, unknown>) {
  const creation = rec((characterData as Record<string, unknown>)?.creation);
  const draft = rec(creation?.draft);
  if (draft && (creation?.status === "COMPLETE" || true)) {
    try {
      return calculateCharacterCreation(draft as never).derived;
    } catch { /* fall through */ }
  }
  return undefined;
}
