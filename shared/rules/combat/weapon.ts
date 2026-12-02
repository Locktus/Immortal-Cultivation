// P5.14 — Weapon proficiency integration (see Phase 6; nothing invented; `not silently`).
import { PROFICIENCY_DN, PROFICIENCY_INSIGHT } from "../dice/dn.js";
export { PROFICIENCY_DN, PROFICIENCY_INSIGHT };
// `not invented`. Full weapon proficiency = P6. 
export const WEAPON_PROFICIENCY_PHASE6 = true; export const WEAPON_PROFICIENCY_NOTES = { seePhase6: true, notInvented: true } as const;
