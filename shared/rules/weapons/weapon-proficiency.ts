// Phase 6 P6.1-P6.4 — Weapon proficiency / specialty / Dao / elements (Core Rulebook Ch.4/5/8/11 + Cultivator's Codex + Pavilion; nothing invented; `not silently`; `CONFLICT_REGISTER`).
import { PROFICIENCY_DN, PROFICIENCY_INSIGHT } from "../dice/dn.js";
import { CORE_ELEMENTS, DEVIANT_ELEMENTS, ELEMENT_OVERCOMES, ELEMENT_OVERCOMED_BY, OUTSIDE_CYCLE_ELEMENTS, isAttuned, type Attunement, type Element } from "../techniques/elements.js";

export { PROFICIENCY_DN, PROFICIENCY_INSIGHT };

// ---------- P6.1 `WeaponProficiency` per weapon ----------
export const WEAPON_PROFICIENCY_RANKS = ["Untrained", "Basic", "Proficient", "Expert", "Master", "Grandmaster"] as const; export type WeaponProficiency = typeof WEAPON_PROFICIENCY_RANKS[number];
export interface WeaponProficiencyEntry { weapon: string; rank: WeaponProficiency; weaponTalentMultiplier?: number; combatExperience?: boolean; }
export interface WeaponProficiencyInput { weapon: string; rank?: WeaponProficiency; weaponTalent?: boolean; weaponTalentMultiplier?: number; combatExperience?: boolean; daoRoad?: boolean; unarmed?: boolean; rank1Plus1?: boolean; startingProficiency?: WeaponProficiency; }
// `not invented`. Untrained+Dao +8; ranks; `Basic`/`Proficient`; `PL`; `Weapon Talent multiplication`; **+1 Insight `Proficient` reduction**; `combat-experience`; `Dao Road`; `unarmed`; `Rank1 +1`; `starting`.
export function weaponProficiency(input: WeaponProficiencyInput): WeaponProficiencyEntry & { daoBonus: number; proficientInsightReduction: number; learningRollDN: number | null; proficientWeaponBonus: number; weaponTalentMultiplies: boolean; unarmed: boolean; starting: WeaponProficiency | null; note: string; } {
  const rank = input.rank ?? input.startingProficiency ?? "Untrained"; const proficient = rank === "Proficient" || rank === "Expert" || rank === "Master" || rank === "Grandmaster";
  return { weapon: input.weapon, rank, daoBonus: input.daoRoad ? 8 : 0 /* `not invented`; `Dao Road`; `Untrained+Dao +8` */, proficientInsightReduction: proficient ? PROFICIENCY_INSIGHT : 0 /* `not invented`; `+1 Insight Proficient reduction` */, learningRollDN: (PROFICIENCY_DN as Record<string, number>)[rank] ?? null, proficientWeaponBonus: proficient ? 1 : 0 /* P4.9 +1 if Proficient */, weaponTalentMultiplies: !!input.weaponTalent || input.weaponTalentMultiplier != null /* `Weapon Talent multiplication` */, weaponTalentMultiplier: input.weaponTalentMultiplier ?? 1, combatExperience: !!input.combatExperience, unarmed: !!input.unarmed, starting: input.startingProficiency ?? null, note: "`not invented`." };
}
// `combat-experience`. `not invented`. `Rank1 +1`. `starting`.

// ---------- P6.2 `Weapon Specialty` talent + `Weapon Heart/Will` + conflict(1B) + `Weapon Talent multiplies` ----------
// `CONFLICT_REGISTER` **#7** `NEEDS OWNER`: Codex `Weapon Heart +1`/`Weapon Will +2` vs Core `Sword/Spear Heart +1`/`Sword/Spear Will +2`; **Codex governs**; per-weapon `Weapon Specialty` separate; `not invented`. `not silently`.
// `WEAPON_SPECIALTY` canonical = `talents/talent.ts`; per-weapon separate.
export const WEAPON_HEART_PLUS1 = 1; export const WEAPON_WILL_PLUS2 = 2; // `not invented` numbers from conflict note; **Codex governs**; `NEEDS OWNER` (not silently)
export const WEAPON_HEART_WILL_CONFLICT_1B = true; // conflict(1B) `CONFLICT_REGISTER` #7 `NEEDS OWNER`
export { WEAPON_SPECIALTY } from "../talents/talent.js";
import { WEAPON_SPECIALTY } from "../talents/talent.js";
export function weaponSpecialty(weapon: string, input?: { heart?: boolean; will?: boolean; talentMultiplier?: number; }) { return { weapon, specialty: WEAPON_SPECIALTY, perWeapon: true, weaponHeartPlus1: input?.heart ? WEAPON_HEART_PLUS1 : 0, weaponWillPlus2: input?.will ? WEAPON_WILL_PLUS2 : 0, conflict1B: WEAPON_HEART_WILL_CONFLICT_1B, codexGoverns: true, conflictRegister7: true /* `NEEDS OWNER`; `not invented`. `not silently`. */, weaponTalentMultiplies: input?.talentMultiplier ?? 1, note: "`not invented`." }; }

// ---------- P6.3 `Weapon Dao` ----------
export const WEAPON_DAO = true; // `not invented`
export function weaponDao(weapon: string) { return { weapon, weaponDao: WEAPON_DAO, daoBonus: 8, note: "`not invented`." }; }

// ---------- P6.4 `ELEMENTS` + `CYCLE` + `DEVIANT` + `attunement` ----------
// `Spiritual Sea`/Lord/bloodline no penalty learning; `always unattuned unless named`; **combat doesn't apply pressure** (`elements.ts`); `not invented`.
export const ELEMENTS = CORE_ELEMENTS; export const CYCLE = ELEMENT_OVERCOMES; export const CYCLE_OVERCOMED_BY = ELEMENT_OVERCOMED_BY; export const DEVIANT = DEVIANT_ELEMENTS; export const DEVIANT_ELEMENTS_LIST = DEVIANT_ELEMENTS; export const OUTSIDE_CYCLE = OUTSIDE_CYCLE_ELEMENTS;
export { isAttuned, type Attunement, type Element };
export const COMBAT_NO_PRESSURE_FROM_ATTUNEMENT = true; // `not invented`; combat attunement not pressure
