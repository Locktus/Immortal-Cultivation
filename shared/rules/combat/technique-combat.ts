// P5.13 — Technique/art/spell in combat (Core Rulebook Ch.8/9/10/12; nothing invented; `not silently`; `not invented`).
// `grade flat`,`SE`,`stage-ability`,`mastery declaration`,`move`,`support`,`element`,`counter`,`fiction`,`one primary`,`not double-count`. `not invented`.
export interface CombatTechniqueInput { grade?: string; seCost?: number; stageAbility?: boolean; masteryDeclaration?: boolean; move?: boolean; support?: boolean; element?: string; counter?: boolean; fiction?: boolean; kind?: "technique" | "art" | "spell"; }
export function combatTechnique(input: CombatTechniqueInput = {}) {
  return { kind: input.kind ?? "technique", grade: input.grade ?? null /* `grade flat` `not invented` */, seCost: input.seCost ?? null, stageAbility: !!input.stageAbility, masteryDeclaration: !!input.masteryDeclaration, move: !!input.move, support: !!input.support, element: input.element ?? null, counter: !!input.counter, fiction: !!input.fiction, onePrimary: true /* `one primary` */, notDoubleCount: true, note: "`not invented`." };
}
