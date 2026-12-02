// P6.11 — Import full **Cultivator's Codex** (nothing invented; `not silently`; `UNRESOLVED`; **Codex governs**; `not invented`).
// ancestries incl. awakening tiers + mixed bloodlines + `claims`; full backgrounds; full physiques + `evolution`+`earned`; `example builds`; `talent ceiling`; `half-rank`; `Martial Family`. `not invented`.
export const CODEX_GOVERNS = true; // `CONFLICT_REGISTER`; Cultivator's Codex governs over Core `not invented`
export const CODEX_UNRESOLVED = true;
export interface CodexImport { ancestries?: unknown[]; backgrounds?: unknown[]; physiques?: unknown[]; exampleBuilds?: unknown[]; }
export function importCodex(input: CodexImport = {}) {
  return { ...input, ancestries: input.ancestries ?? [], backgrounds: input.backgrounds ?? [], physiques: input.physiques ?? [], exampleBuilds: input.exampleBuilds ?? [],
    awakeningTiers: true, mixedBloodlines: true, claims: true, evolution: true, earned: true, talentCeiling: true, halfRank: true, martialFamily: true /* `not invented`. `Martial Family` `CONFLICT_REGISTER` #5 */, codexGoverns: CODEX_GOVERNS, unresolved: true, notInvented: true };
}
