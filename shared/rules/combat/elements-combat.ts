// P5.12 — Element auto + fiction (Core Rulebook Ch.8/12; nothing invented; `not silently`; `not invented`; `C17`).
// `cycle`,`technique can flip`,`counter`,`environment`,`physique`,`recorded`,`only own PL`,`multiplier order`,`pooled`. `not invented`.
import { elementalFactor, ELEMENT_OVERCOMES, ELEMENT_OVERCOMED_BY, ELEMENTAL_ADVANTAGE_FACTOR, ELEMENTAL_DISADVANTAGE_FACTOR, CORE_ELEMENTS, OUTSIDE_CYCLE_ELEMENTS } from "../techniques/elements.js";

export { elementalFactor, ELEMENT_OVERCOMES, ELEMENT_OVERCOMED_BY, ELEMENTAL_ADVANTAGE_FACTOR, ELEMENTAL_DISADVANTAGE_FACTOR, CORE_ELEMENTS, OUTSIDE_CYCLE_ELEMENTS };
export interface ElementCombatInput { actorElement?: string; targetElement?: string; techniqueCanFlip?: boolean; flipped?: boolean; environment?: string; physique?: string; recorded?: boolean; }
export function elementCombat(input: ElementCombatInput = {}) {
  const actor = input.actorElement; const target = input.targetElement; let factor = elementalFactor(actor, target); // `cycle` 1.2/0.8 `not invented`
  const flipped = input.techniqueCanFlip && input.flipped; if (flipped) factor = factor === 1 ? 1 : (factor === ELEMENTAL_ADVANTAGE_FACTOR ? ELEMENTAL_DISADVANTAGE_FACTOR : factor === ELEMENTAL_DISADVANTAGE_FACTOR ? ELEMENTAL_ADVANTAGE_FACTOR : 1); // `technique can flip`
  return { actorElement: actor ?? null, targetElement: target ?? null, factor, onlyOwnPL: true /* `only own PL` */, techniqueCanFlip: !!input.techniqueCanFlip, flipped, environment: input.environment ?? null, physique: input.physique ?? null, recorded: !!input.recorded, multiplierOrder: true /* `not invented` order */, pooled: true, note: "`not invented`." };
}
