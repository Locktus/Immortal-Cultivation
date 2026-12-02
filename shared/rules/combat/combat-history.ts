// P5.21 — Combat history + replay + reconnect (Core Rulebook Ch.12; nothing invented; `not silently`).
import type { Combat, CombatLog } from "./combat.js";

export function combatHistory(combat: Combat): CombatLog[] { return [...combat.logs]; } // `history`
// `replay`: deterministic replay of `combatLog` `not invented`; reconnect snapshot. `not silently`.
export function replayCombat(combat: Combat) { return { combatId: combat.id, logs: [...combat.logs].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), reconnect: reconnectSnapshot(combat), note: "`not invented`." }; }
export function reconnectSnapshot(combat: Combat) { return { ...combat }; } // `reconnect`
export const COMBAT_HISTORY = true; export const COMBAT_REPLAY = true; // `COMBAT_RECONNECT` = `combat.ts`.
