// P6.6/P6.7/P6.8 — `Technique`, `MartialArt`, `Spell` models + rules (Core Rulebook Ch.8/9/10; nothing invented; `not silently`; `not invented`).
import { GRADES, TECHNIQUE_GRADE, SPELL_RANKS, SPELL_CASTING_TYPES, type Grade, type Casting, type Mastery } from "./grade-mastery.js";

// `not invented`. `UNRESOLVED`.
export interface Technique {
  id?: string; name: string; grade: Grade; baseRate?: number; ceiling?: string; // `Grade`,`ceiling`; `not invented`
  stageAbility?: string; combatBonus?: number; seCost?: number; // `stage-ability`,`combat bonus`,`SE`
  milestone?: string; restriction?: string; attunement?: string; xp?: number; // `milestone`,`restriction`,`attunement`,`XP`
  compatibility?: string; backlash?: string; provenance?: string; dual?: boolean; // `compatibility`,`backlash`,`provenance`,`Dual`
}
export const TECHNIQUE_GRADES = GRADES; export const TECHNIQUE_GRADE_TABLE = TECHNIQUE_GRADE;
export function techniqueRules(t: Technique) { return { ...t, grade: t.grade ?? "Mortal", notInvented: true }; } // `not invented`; `not silently`

export interface MartialArt {
  id?: string; name: string; tier?: Grade; seCost?: number; moves?: string[]; support?: boolean; // `tier`,`SE`,`move list`,`support`
  onePrimary?: boolean; martialIntent?: boolean; dao?: boolean; // `one primary`,`Martial Intent/Dao`
  foldIn?: boolean; stacking?: boolean; lasting?: boolean; combatBonus?: number; mastery?: Mastery; // `fold-in`,`stacking`,`lasting`,`combat bonus`
}
export const MARTIAL_ART_TIERS = GRADES; export const NOT_PL_FROM_MASTERY = true; // `not PL from mastery`
export function martialArtRules(m: MartialArt) { return { ...m, tier: m.tier ?? "Mortal", onePrimary: m.onePrimary ?? true, notPLFromMastery: NOT_PL_FROM_MASTERY, notInvented: true }; } // `not invented`

export interface Spell {
  id?: string; name: string; rank: number; grade?: Grade; seCost?: number; plBonus?: number; insight?: number; // `rank`,`SE`,`+PL`,`Insight`
  books?: string[]; scrolls?: string[]; casting?: Casting; // `books/scrolls`,`casting`
  softRealmPressure?: boolean; combination?: boolean; growing?: boolean; rejuvenate?: boolean; mastery?: Mastery; // `soft realm Pressure`,`combination`,`growing`,`Rejuvenate`,`not PL from mastery`
}
export const SPELL_RANK_LIST = SPELL_RANKS; export const SPELL_CASTING = SPELL_CASTING_TYPES; export const SPELL_RANK1 = 1; // `not invented`
export function spellRules(s: Spell) { return { ...s, rank: Math.max(1, Math.min(7, s.rank)), notPLFromMastery: NOT_PL_FROM_MASTERY, notInvented: true }; } // `not invented`
