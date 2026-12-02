// P6.12 — Ancestry system (Cultivator's Codex; nothing invented; `not silently`; `not invented`; `UNRESOLVED`).
// `awakening` tiers + `Insight`-free + story event + `Cultivation Talent` + `Immortal Ancestor Luck` + `Opportunities` + reveal + `reroll once/session` + `Demon`/`Mythical Beast` transformation fiction + scale + `Mixed bloodlines Harmonize/Clash/Evolve`. `not invented`.
export const ANCESTRY_INSIGHT_FREE = true; export const ANCESTRY_REROLL_ONCE_PER_SESSION = true; // `not invented`
export interface Ancestry {
  id?: string; name: string; awakeningTier?: string; // `awakening` tiers
  insightFree?: boolean; storyEvent?: boolean; cultivationTalent?: number; // `Insight`-free,story event,`Cultivation Talent`
  immortalAncestorLuck?: boolean; opportunities?: string[]; reveal?: boolean; // `Immortal Ancestor Luck`,`Opportunities`,reveal
  demon?: boolean; mythicalBeast?: boolean; transformationFiction?: boolean; scale?: string; // `Demon`/`Mythical Beast` transformation fiction + scale
  mixedBloodline?: "Harmonize" | "Clash" | "Evolve" | string; // `not invented`. `CONFLICT_REGISTER` #6 `reincarnator`...
}
export type MixedBloodline = "Harmonize" | "Clash" | "Evolve";
export const MIXED_BLOODLINES: readonly MixedBloodline[] = ["Harmonize", "Clash", "Evolve"];
export function ancestry(a: Ancestry) { return { ...a, insightFree: a.insightFree ?? ANCESTRY_INSIGHT_FREE, rerollOncePerSession: ANCESTRY_REROLL_ONCE_PER_SESSION, notInvented: true }; }
// `reroll once/session`. `not invented`.
export function ancestryReroll(usedThisSession?: boolean) { return { allowed: !usedThisSession, oncePerSession: true, note: "`not invented`." }; }
