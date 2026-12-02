// P5.16 — `Pressure` sources (Core Rulebook Ch.2/12 + Body; nothing invented; `not silently`; `not invented`).
// `realm suppression`,`incompatible element`,`injury`,`exhaustion`,`fear`,`Hollowed`,`Momentum`,`Disciplined`,`Evasive`,`Relentless`,`cancel`,`recorded`.
import { resolveRollCondition, type ResolvedRollCondition, type CoreRollCondition } from "../dice/dice.js";

export const PRESSURE_SOURCES = ["realm suppression", "incompatible element", "injury", "exhaustion", "fear", "Hollowed", "Momentum", "Disciplined", "Evasive", "Relentless", "ChronicIllness", "QiDeviation", "Backlash", "PressureOnCultivation"] as const; // recorded; `not invented`
export type PressureSource = typeof PRESSURE_SOURCES[number] | string;
export const PRESSURE_ADVANTAGE_CANCEL = true; // `cancel` Advantage + Pressure cancel `not invented`
// `Advantage` sources `recorded`. `not invented`. `resolveRollCondition`.
export function pressureRollCondition(pressureSources: PressureSource[], advantageSources?: string[], condition?: CoreRollCondition): ResolvedRollCondition { return resolveRollCondition({ condition, advantageSources, pressureSources: pressureSources.map(String) }); }
export const PRESSURE_RECORDED = true;
