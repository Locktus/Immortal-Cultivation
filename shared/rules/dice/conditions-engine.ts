// P4.22 — Conditions engine (Core Rulebook Ch.2/3/4/12/16; Body; nothing invented; `not silently`; `not invented`; `UNRESOLVED`).
// `Advantage/Pressure sources + cancel`, `Exhausted`, `Hollowed`, `Qi deviation`, `backlash`, `injuries`, `Pressure on cultivation`, `restoration`.
import { resolveRollCondition, type ResolvedRollCondition, type CoreRollCondition } from "./dice.js";
import { CONDITIONS, type Condition } from "./conditions.js";

export interface ConditionState { conditions: Array<Condition | string>; advantageSources: string[]; pressureSources: string[]; } // `not invented`
export function emptyConditions(): ConditionState { return { conditions: [], advantageSources: [], pressureSources: [] }; }

export function applyCondition(state: ConditionState, condition: Condition | string, opts?: { advantageSource?: boolean; pressureSource?: boolean; }): ConditionState {
  const conditions = state.conditions.includes(condition) ? state.conditions : [...state.conditions, condition]; // `not invented`
  const advantageSources = opts?.advantageSource ? [...state.advantageSources, condition] : state.advantageSources; // named sources never stack
  const pressureSources = opts?.pressureSource ? [...state.pressureSources, condition] : state.pressureSources;
  return { conditions, advantageSources, pressureSources };
}
export function removeCondition(state: ConditionState, condition: Condition | string): ConditionState {
  return { conditions: state.conditions.filter((c) => c !== condition), advantageSources: state.advantageSources.filter((s) => s !== condition), pressureSources: state.pressureSources.filter((s) => s !== condition) };
}
// `restoration`.
export function restoreConditions(state: ConditionState, which?: Array<Condition | string>) { return which ? which.reduce((s, c) => removeCondition(s, c), state) : emptyConditions(); }
// `Advantage/Pressure sources + cancel` (`not invented`; `resolveRollCondition`).
export function conditionRollCondition(state: ConditionState, condition?: CoreRollCondition): ResolvedRollCondition { return resolveRollCondition({ condition, advantageSources: state.advantageSources, pressureSources: state.pressureSources }); }

// named conditions present in `CONDITIONS`. `not invented`.
export const CONDITIONS_LIST = CONDITIONS;
export const CONDITION_ENGINE_FLAGS = {
  exhausted: "Exhausted", hollowed: "Hollowed", qiDeviation: "QiDeviation", backlash: ["MildBacklash", "SevereBacklash", "CatastrophicBacklash", "Backlash"], injuries: ["Downed", "Exposed", "Unconscious", "Incapacitated", "MeridianDamage", "StatPenalty", "MaxStaminaReduced", "MindScattered"], pressureOnCultivation: "PressureOnCultivation", advantagePressureCancel: true, restoration: true
} as const;
