// P5.18 — Hordes (Core Rulebook Ch.13 full; nothing invented; `not invented`; `not silently`; Body `Vital env`).
// shared pool; `HORDE_TRAITS`; 5 levers + scales + DN + degree; `break 25 +5/+10`; `Relentless/Disciplined/Swarming/Evasive/Armored/Momentum`; `spillover`,`champions`,`adaptation`,`frontage/reach`,`read horde`. `not invented`.
import { HORDE_TRAITS, HORDE_LEVERS, HORDE_SCALE_STRIKE, HORDE_SCALE_DEGREE, HORDE_BREAK_BASE, HORDE_BREAK_MAX, HORDE_MOMENTUM_FACTOR, HORDE_ARMORED_SEVERITY_STEP } from "../dice/dn.js";
import { hordeLeverRoll, readHorde, hordeBreakThreshold } from "../dice/extended-rolls.js";

export { HORDE_TRAITS, HORDE_LEVERS, HORDE_SCALE_STRIKE, HORDE_SCALE_DEGREE, HORDE_BREAK_BASE, HORDE_BREAK_MAX, HORDE_MOMENTUM_FACTOR, HORDE_ARMORED_SEVERITY_STEP, hordeLeverRoll, readHorde, hordeBreakThreshold };
export const HORDE_TRAIT_NAMES = HORDE_TRAITS; // `Momentum`,`Relentless`,`Disciplined`,`Swarming`,`Evasive`,`Armored`
export interface Horde { id: string; name?: string; sharedPoolCurrent: number; sharedPoolMax: number; traits?: typeof HORDE_TRAITS[number][]; champions?: string[]; frontage?: number; reach?: number; adaptation?: boolean; } // `not invented`
export function hordeBreak(input: { base?: number; setbacks?: number; terrifying?: boolean; traitReplacesBase?: number; }) { return hordeBreakThreshold(input); } // `break 25 +5/+10 max50`; trait replaces base `not invented`
// `not invented`. `spillover`,`champions`,`adaptation`,`frontage/reach`,`not invented`,`Body Vital env`.
export const HORDE_NOTES = { sharedPool: true, spillover: true, champions: true, adaptation: true, frontageReach: true, notInvented: true, bodyVitalEnv: true, breakBase: HORDE_BREAK_BASE, breakMax: HORDE_BREAK_MAX } as const;
