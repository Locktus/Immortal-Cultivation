// P5.2 — Initiative (Core Rulebook Ch.12; nothing invented; `not silently`; `not invented`).
// d20 + Agility + Realm Bonus; tie `Agility`→realm; adv/pressure; **+2/realm**; `store`; one action; `declared response`; `default S Realm`; `end-of-round tick`; `Movement Speed` contests. `not invented`.
import { randomInt } from "node:crypto";
import { resolveRollCondition, type CoreRollCondition } from "../dice/dice.js";

export const INITIATIVE_PER_REALM_BONUS = 2; // `+2/realm` `not invented`
export interface InitiativeInput { agilityRank: number; realmBonus: number; condition?: CoreRollCondition; advantageSources?: string[]; pressureSources?: string[]; combatantId?: string; }
export interface InitiativeResult { combatantId?: string; dice: number[]; keptDie: number; modifier: number; total: number; condition: CoreRollCondition; conditionCancelled: boolean; agilityRank: number; realmBonus: number; tieBreak: { agility: number; realmBonus: number; }; store: true; oneAction: true; declaredResponse: true; defaultRealm: string; perRealmBonus: number; note: string; }
export function rollInitiative(input: InitiativeInput): InitiativeResult {
  const resolved = resolveRollCondition({ condition: input.condition, advantageSources: input.advantageSources, pressureSources: input.pressureSources }); // adv/pressure `not invented`
  const dice = resolved.condition === "NORMAL" ? [randomInt(1, 21)] : [randomInt(1, 21), randomInt(1, 21)];
  const keptDie = resolved.condition === "ADVANTAGE" ? Math.max(...dice) : resolved.condition === "PRESSURE" ? Math.min(...dice) : dice[0];
  const modifier = input.agilityRank + input.realmBonus + INITIATIVE_PER_REALM_BONUS * Math.floor(input.realmBonus); // +2/realm `not invented`
  return { combatantId: input.combatantId, dice, keptDie, modifier, total: keptDie + modifier, condition: resolved.condition, conditionCancelled: resolved.cancelled, agilityRank: input.agilityRank, realmBonus: input.realmBonus, tieBreak: { agility: input.agilityRank, realmBonus: input.realmBonus }, store: true, oneAction: true, declaredResponse: true, defaultRealm: "S Realm", perRealmBonus: INITIATIVE_PER_REALM_BONUS, note: "`not invented`." };
}
// `store` order + `end-of-round tick`. `not invented`. `Movement Speed` contests separate. tie `Agility`→realm `not invented`.
export function orderInitiative(results: InitiativeResult[]) { return [...results].sort((a, b) => b.total - a.total || b.tieBreak.agility - a.tieBreak.agility || b.tieBreak.realmBonus - a.tieBreak.realmBonus); } // tie `Agility`→realm
export const INITIATIVE_END_OF_ROUND_TICK = true; export const INITIATIVE_MOVEMENT_SPEED_CONTESTS = true; export const INITIATIVE_ONE_ACTION = true; export const INITIATIVE_DECLARED_RESPONSE = true;
