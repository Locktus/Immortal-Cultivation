// P1.5 — Canonical element model (Core Rulebook Ch.8 "Elements and Deviant Paths"; Ch.12 elemental; Codex physiques).
// 5 core + deviant; cycle ×1.2/×0.8 own PL only; fiction can flip; attunement (learning/cultivation pressure, not combat);
// per-physique element effects (Lord ×1.3 PL + ×2 DCR + resistance; Conflagrated soul; Pure...) — not invented. See C17/P6.

export const CORE_ELEMENTS = ["Earth", "Wood", "Fire", "Water", "Metal"] as const;
export type CoreElement = (typeof CORE_ELEMENTS)[number];

export const DEVIANT_ELEMENTS = ["Lightning", "Spirit", "Void", "Yin", "Yang"] as const; // "and others"; recorded UNRESOLVED
export type DeviantElement = (typeof DEVIANT_ELEMENTS)[number];
export type Element = CoreElement | DeviantElement | string;

// Element table (Core Ch.8); default, not a law; technique text can flip; `Spirit/Void/Yin/Yang` outside cycle.
export const ELEMENT_OVERCOMES: Record<string, string[]> = {
  Wood: ["Earth"],
  Earth: ["Water"],
  Water: ["Fire", "Lightning"],
  Fire: ["Metal"],
  Metal: ["Wood", "Lightning"],
  Lightning: ["Water", "Metal"]
};
export const ELEMENT_OVERCOMED_BY: Record<string, string[]> = {
  Wood: ["Metal", "Fire"],
  Earth: ["Wood", "Fire", "Lightning"],
  Water: ["Earth"],
  Fire: ["Water"],
  Metal: ["Fire", "Water"],
  Lightning: ["Earth"]
};
export const OUTSIDE_CYCLE_ELEMENTS = ["Spirit", "Void", "Yin", "Yang"];
export const YIN_YANG_OPPOSING = ["Yin", "Yang"]; // naturally oppose each other

export const ELEMENTAL_ADVANTAGE_FACTOR = 1.2;
export const ELEMENTAL_DISADVANTAGE_FACTOR = 0.8;

export function elementalFactor(actorElement: string | undefined, targetElement: string | undefined): number {
  if (!actorElement || !targetElement) return 1;
  const a = actorElement;
  const t = targetElement;
  if (OUTSIDE_CYCLE_ELEMENTS.includes(a) || OUTSIDE_CYCLE_ELEMENTS.includes(t)) return 1; // outside cycle unless technique says
  if ((ELEMENT_OVERCOMES[a] ?? []).includes(t)) return ELEMENTAL_ADVANTAGE_FACTOR;
  if ((ELEMENT_OVERCOMED_BY[a] ?? []).includes(t)) return ELEMENTAL_DISADVANTAGE_FACTOR;
  return 1;
}

// Attunement (Core Ch.8): Spiritual Sea / matching Lord / bloodline → no penalty learning that element;
// unattuned element → Pressure on Learning Rolls + cultivation checks relying on it (Complication may trigger backlash);
// deviant elements always unattuned unless a Physique names them; NOT applied to combat exchanges.
export type AttunementSource = "spiritual-sea" | "lord-physique" | "bloodline" | "named-deviant" | "none";
export interface Attunement { element: string; source: AttunementSource; }
export function isAttuned(attunements: Attunement[], element: string): boolean {
  return attunements.some((a) => a.element === element && a.source !== "none");
}
