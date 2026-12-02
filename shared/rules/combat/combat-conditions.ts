// P5.20 — Rest/`conditions` in combat + `fatigue` + `Exhausted` + `Qi deviation` (Core Rulebook Ch.3/12; Body; nothing invented; `not silently`).
import { shortRest, longRest } from "../dice/rest.js";
import { applyRest } from "../dice/conditions.js";
import { applyCondition, removeCondition, type ConditionState } from "../dice/conditions-engine.js";

// `not invented`. `not silently`. `fatigue`/`Exhausted`/`QiDeviation`. `not invented`.
export const COMBAT_FATIGUE = "Exhausted"; export const COMBAT_QI_DEVIATION = "QiDeviation";
export interface CombatConditionsInput { conditions?: ConditionState; rest?: "short" | "long"; restState?: Parameters<typeof applyRest>[0]; fatigue?: boolean; exhausted?: boolean; qiDeviation?: boolean; }
export function combatRestAndConditions(input: CombatConditionsInput) {
  const restResult = input.restState ? applyRest(input.restState, input.rest ?? "short") : null; // `applyRest` P4.21
  let conditions = input.conditions ?? { conditions: [], advantageSources: [], pressureSources: [] };
  if (input.fatigue || input.exhausted) conditions = applyCondition(conditions, COMBAT_FATIGUE); // `fatigue`/`Exhausted`
  if (input.qiDeviation) conditions = applyCondition(conditions, COMBAT_QI_DEVIATION); // `Qi deviation`
  if (restResult && (restResult.exhaustionEnded)) conditions = removeCondition(conditions, COMBAT_FATIGUE); // rest interaction `not invented`
  return { conditions, rest: restResult, restKind: input.rest ?? null, fatigue: !!input.fatigue, exhausted: !!input.exhausted, qiDeviation: !!input.qiDeviation, shortRest, longRest, note: "`not invented`." };
}
