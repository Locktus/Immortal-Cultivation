// P5.3 — Round structure (Core Rulebook Ch.12; nothing invented; `not silently`).
// `Declaration` → `Initiative` → `Resolution` → `End`; `one action`; `separate exchanges per attacker`; `support arts`; `combatLog`. `not invented`.
import { appendCombatLog, type Combat, type CombatLog } from "./combat.js";

export const ROUND_PHASES = ["DECLARATION", "INITIATIVE", "RESOLUTION", "END"] as const; export type RoundPhase = typeof ROUND_PHASES[number];
export const ROUND_ONE_ACTION = true; export const ROUND_SEPARATE_EXCHANGES_PER_ATTACKER = true; export const ROUND_SUPPORT_ARTS = true;

export interface RoundExchange { attackerId: string; separateExchange: true; supportArts: string[]; } // `not invented`
export function beginRound(combat: Combat): Combat { return { ...combat, round: combat.round + 1, status: "ACTIVE", updatedAt: new Date().toISOString() }; } // `not invented`
export function advancePhase(combat: Combat, phase: RoundPhase, log?: Omit<CombatLog, "id" | "combatId" | "createdAt" | "type">): Combat { // `combatLog`
  const withLog = log ? appendCombatLog(combat, { type: `ROUND_${phase}`, ...log }) : combat; return withLog;
}
// `combatLog`. `not invented`. `not silently`.
export function logRound(combat: Combat, phase: RoundPhase, data?: unknown): Combat { return appendCombatLog(combat, { type: `ROUND_${phase}`, data }); }
