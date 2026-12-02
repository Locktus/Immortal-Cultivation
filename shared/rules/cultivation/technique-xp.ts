// P6.14 — `Cultivation technique XP bucket` + `technique-level total` + `compatibility` (Core Rulebook Ch.7/8; nothing invented; `not silently`; `not invented`; `P4.15`).
export const TECHNIQUE_XP_BUCKET = true; // `not invented`
export interface TechniqueXP { name: string; xpBucket?: number; levelTotal?: number; compatibility?: string; } // `not invented`
export function techniqueXP(t: TechniqueXP) { return { name: t.name, xpBucket: t.xpBucket ?? 0, techniqueLevelTotal: t.levelTotal ?? t.xpBucket ?? 0, compatibility: t.compatibility ?? null, notInvented: true }; }
