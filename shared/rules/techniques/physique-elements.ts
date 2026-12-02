// P6.5 — `PHYSIQUE` element effects (Core Rulebook Ch.8 + Cultivator's Codex; nothing invented; `not silently`; `not invented`; `C17`).
// `Lord` ×1.3 PL + ×2 DCR + resist; `Conflagrated`; `Pure`; `Lightning Lord`; `Sarira`. `not invented`.
export const PHYSIQUE_ELEMENT_LORD_PL = 1.3; export const PHYSIQUE_ELEMENT_LORD_DCR = 2; // `not invented` (`elements.ts` note)
export const PHYSIQUE_LORD_RESIST = true; export const CONFLAGRATED = true; export const PURE = true; export const LIGHTNING_LORD = true; export const SARIRA = true; // `not invented`
export interface PhysiqueElementInput { physique?: string; element?: string; lord?: boolean; conflagrated?: boolean; pure?: boolean; sarira?: boolean; }
export function physiqueElementEffects(input: PhysiqueElementInput = {}) {
  const lord = !!input.lord; return { physique: input.physique ?? null, element: input.element ?? null, plMultiplier: lord ? PHYSIQUE_ELEMENT_LORD_PL : 1 /* `not invented`; `only own PL` */, dcrMultiplier: lord ? PHYSIQUE_ELEMENT_LORD_DCR : 1, resistance: lord ? PHYSIQUE_LORD_RESIST : false, conflagrated: !!input.conflagrated || /conflagrated/i.test(input.physique ?? ""), pure: !!input.pure, sarira: !!input.sarira, lightningLord: /lightning lord/i.test(input.physique ?? ""), note: "`not invented`." };
}
