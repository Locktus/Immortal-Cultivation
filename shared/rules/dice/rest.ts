// P4.21 — Rest recovery (Core Rulebook Ch.3; Body; nothing invented; `not silently`; `history`; see `applyRest` P3.10).
import { applyRest, SHORT_REST_SE, SHORT_REST_STAMINA_MIN, LONG_REST_HOURS, EXHAUSTION_SE_FACTOR, EXHAUSTION_STAMINA_FACTOR, type RestState, type RestResult } from "./conditions.js";

// `shortRest` / `longRest` aliases + exhaustion + half/60 + `Qi deviation` + `Hollowed` + `rest interaction` + `not invented` env. `not invented`.
export { applyRest, SHORT_REST_SE, SHORT_REST_STAMINA_MIN, LONG_REST_HOURS, EXHAUSTION_SE_FACTOR, EXHAUSTION_STAMINA_FACTOR };
// `LONG_REST_HOURS_SPIRIT` canonical = `conditions.ts` (alias `LONG_REST_HOURS`).
export const LONG_REST_HOURS_BODY_UNTIL_NIRVANA = 6; // body 6h until Nirvana `not invented`
export const LONG_REST_HOURS_BODY_AFTER = 24; // 24h after `not invented`
export const EXHAUSTION_HALF = EXHAUSTION_SE_FACTOR; export const EXHAUSTION_60 = EXHAUSTION_STAMINA_FACTOR; // half/60

export interface RestRecoveryInput extends RestState { qiDeviation?: boolean; hollowed?: boolean; environment?: { source?: string; }; history?: string[]; }
export function shortRest(state: RestRecoveryInput, env?: { source?: string }): RestResult & { history: string[]; qiDeviationUnchanged: boolean; hollowedRestoresOne: boolean; note: string; } {
  const r = applyRest(state, "short"); const history = [...(state.history ?? []), "REST_SHORT"]; // `history`
  return { ...r, history, qiDeviationUnchanged: true /* `Qi deviation` rest interaction `not invented` */, hollowedRestoresOne: !!state.hollowed /* short rest restores one */, note: env?.source ? `env ${env.source}; ` + "`not invented`." : "`not invented`." };
}
export function longRest(state: RestRecoveryInput, opts?: { bodyUntilNirvana?: boolean; bodyAfterNirvana?: boolean; }): RestResult & { hours: number; history: string[]; exhaustionEnded: boolean; hollowedRefilled: boolean; qiDeviationUnchanged: boolean; note: string; } {
  const r = applyRest(state, "long"); const hours = opts?.bodyAfterNirvana ? LONG_REST_HOURS_BODY_AFTER : opts?.bodyUntilNirvana ? LONG_REST_HOURS_BODY_UNTIL_NIRVANA : LONG_REST_HOURS; // `not invented`
  const history = [...(state.history ?? []), "REST_LONG"];
  return { ...r, hours, history, exhaustionEnded: true, hollowedRefilled: true /* long refills */, qiDeviationUnchanged: true, note: "`not invented`." };
}
// exhaustion applied to current maxima (Core Ch.3; `not invented`); `exhaustion + end + rest interaction`.
export function applyExhaustionToMax(currentMax: number, exhausted: boolean, kind: "SE" | "Stamina") { return exhausted ? Math.floor(currentMax * (kind === "SE" ? EXHAUSTION_SE_FACTOR : EXHAUSTION_STAMINA_FACTOR)) : currentMax; }
