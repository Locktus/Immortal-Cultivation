// P5.5 — Downed / Exposed / Rescue / Wake / Death / Revival (Core Rulebook Ch.12; `Nascent Soul`; nothing invented; `not silently`; `UNRESOLVED`).
import { DOWNED_WAKE_HOURS, DOWNED_WAKE_STAMINA, EXPOSED_D6_KILL_ON, RESCUE_DN, RESCUE_DN_COLLAPSED } from "../dice/conditions.js";

export { DOWNED_WAKE_HOURS, DOWNED_WAKE_STAMINA, EXPOSED_D6_KILL_ON, RESCUE_DN, RESCUE_DN_COLLAPSED };
export const NASCENT_SOUL_REVIVE_PRICE = "`not invented`"; // `not invented`
export const SARIRA_GOLDEN_BODY_NATURAL_DEFENSE = true; // `not invented`
export interface DownedState { downed: boolean; exposed: boolean; unconscious: boolean; incapacitated: boolean; dead?: boolean; revived?: boolean; }
export function downedState(opts?: Partial<DownedState>): DownedState { return { downed: true, exposed: true, unconscious: true, incapacitated: true, ...opts }; } // `not invented`
// `exposed d6 1-2 kill`.
export function exposedD6Kill(roll: number) { return EXPOSED_D6_KILL_ON.includes(roll); }
// `wake 1h @1` `not invented`.
export function wake() { return { wakeHours: DOWNED_WAKE_HOURS, wakeStamina: DOWNED_WAKE_STAMINA, condition: "restored", downed: false }; }
// `rescue DN12/16`.
export function rescueDN(collapsed?: boolean) { return collapsed ? RESCUE_DN_COLLAPSED : RESCUE_DN; }
// `finishing blow no roll unless defense/natural body`; `Sarira/Golden Body` natural defense; `not invented`.
export function finishingBlow(input?: { naturalDefense?: boolean; defense?: boolean; sariraOrGoldenBody?: boolean; }) { return { noRollUnlessDefenseOrNaturalBody: true, blockedByDefense: !!(input?.defense || input?.naturalDefense || input?.sariraOrGoldenBody || SARIRA_GOLDEN_BODY_NATURAL_DEFENSE), note: "`not invented`." }; }
// `Death`/`Revival`. `not invented`. `Nascent Soul` revive price. `Boss objective`.
export function revival(input?: { nascentSoul?: boolean; price?: string; bossObjective?: boolean; }) { return { deadCanRevive: true, nascentSoulRevivePrice: input?.nascentSoul ? NASCENT_SOUL_REVIVE_PRICE : null, price: input?.price ?? NASCENT_SOUL_REVIVE_PRICE, bossObjective: !!input?.bossObjective, revivedCondition: "Revived", note: "`not invented`." }; }
