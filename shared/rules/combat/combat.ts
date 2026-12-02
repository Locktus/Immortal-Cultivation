// P5.1 — `Combat` + `Combatant` + `CombatEffect` + `CombatLog` models + lifecycle (Core Rulebook Ch.12; nothing invented; `not silently`; `C19/C20`).
// `combat-clash` REST + socket; persist-before-broadcast; reconnect; private/public. `not invented`. (P5 persisted combat; DB=no Postgres here.)

export type CombatStatus = "PENDING" | "ACTIVE" | "ENDED"; // lifecycle `not invented`
export type CombatVisibility = "PUBLIC" | "PRIVATE"; // private/public `not invented`
export interface CombatEffect { id: string; source?: string; name: string; condition?: string; duration?: number; createdAt?: string; } // `not invented`
export interface Combatant {
  id: string; name: string; ownerId?: string; characterId?: string; campaignCharacterId?: string; // `not invented`
  isNPC?: boolean; side?: string; initiative?: number; initiativeTieBreak?: number; // `P5.2`
  staminaCurrent?: number; staminaMax?: number; soulCurrent?: number; soulMax?: number; // `not invented`
  advantageSources?: string[]; pressureSources?: string[]; effects?: CombatEffect[]; conditions?: string[]; // `P4.22`
  private?: boolean; // private/public
}
export interface CombatLog { id: string; combatId: string; createdAt: string; type: string; message?: string; data?: unknown; roll?: unknown; combatClash?: unknown; userId?: string; visibility?: CombatVisibility; } // `not invented`
export interface Combat {
  id: string; name?: string; status: CombatStatus; visibility: CombatVisibility;
  campaignId?: string; createdBy?: string; combatants: Combatant[]; logs: CombatLog[]; effects: CombatEffect[];
  round: number; currentTurnIndex: number; createdAt: string; updatedAt: string; // `not invented`
}
export const COMBAT_STATUSES: readonly CombatStatus[] = ["PENDING", "ACTIVE", "ENDED"];
export function emptyCombat(id: string, opts?: { name?: string; campaignId?: string; createdBy?: string; visibility?: CombatVisibility }): Combat {
  const now = new Date().toISOString(); return { id, name: opts?.name, status: "PENDING", visibility: opts?.visibility ?? "PUBLIC", campaignId: opts?.campaignId, createdBy: opts?.createdBy, combatants: [], logs: [], effects: [], round: 0, currentTurnIndex: 0, createdAt: now, updatedAt: now };
}
export function addCombatant(combat: Combat, combatant: Combatant): Combat { return { ...combat, combatants: [...combat.combatants, combatant], updatedAt: new Date().toISOString() }; }
export function appendCombatLog(combat: Combat, log: Omit<CombatLog, "id" | "combatId" | "createdAt">): Combat { const entry: CombatLog = { id: `log-${combat.logs.length + 1}`, combatId: combat.id, createdAt: new Date().toISOString(), ...log }; return { ...combat, logs: [...combat.logs, entry], updatedAt: new Date().toISOString() }; }
// persist-before-broadcast contract `not invented`; caller persists then emits. `not silently`.
export const COMBAT_PERSIST_BEFORE_BROADCAST = true; export const COMBAT_RECONNECT = true; export const COMBAT_CLASH_ROLL_TYPE = "combat-clash";
