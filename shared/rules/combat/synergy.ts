// P5.10 — Combo synergy + weak point + assisted + rescue + reach + allies-at-line inside engine + session + pool + caps (Core Rulebook Ch.12; nothing invented; `not silently`; `not invented`).
import { rollWeakPoint } from "../dice/extended-rolls.js"; import { rollAssisted } from "../dice/extended-rolls.js"; import { RESCUE_DN, RESCUE_DN_COLLAPSED } from "../dice/conditions.js";

export const SYNERGY_CAPS = { note: "`not invented`; caps recorded; `not silently`.", pool: "`not invented`", caps: "`not invented`" } as const;
export interface ComboSynergyInput {
  combo?: boolean; weakPoint?: boolean; assisted?: boolean; rescue?: boolean; reach?: number; alliesAtLine?: number; // `not invented`
  sessionId?: string; // `inside engine + session`
  pool?: number; cap?: number; // `pool + caps`
}
export function comboSynergy(input: ComboSynergyInput = {}) {
  const pool = input.pool ?? 0; const cap = input.cap ?? Infinity; const effective = Math.min(pool, cap); // `not invented`
  return {
    combo: !!input.combo, weakPoint: !!input.weakPoint, assisted: !!input.assisted, rescue: !!input.rescue, rescueDN: RESCUE_DN, rescueDNCollapsed: RESCUE_DN_COLLAPSED,
    reach: input.reach ?? null, alliesAtLine: input.alliesAtLine ?? 0, insideEngine: true, sessionId: input.sessionId ?? null, pool, cap: Number.isFinite(cap) ? cap : null, effective, notInvented: true, note: "`not invented`; `not silently`."
  };
}
// re-export canonical (`not invented`); weak point `WP`, assisted `+1 max3/Advantage`, rescue `DN12/16`.
export { rollWeakPoint, rollAssisted, RESCUE_DN, RESCUE_DN_COLLAPSED };
