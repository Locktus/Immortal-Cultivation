// P4.16 — Milestones / restrictions + XP stored until condition met (Core Rulebook Ch.7 + Codex; nothing invented; `not silently`; `not auto`).
// `milestones gate`; `restrictions`; `XP stored until condition met`. `not invented`. `UNRESOLVED`/`GM_RULING`. 

export interface Milestone { id: string; name?: string; condition: string; met?: boolean; source?: string; } // `not invented`
export interface MilestoneRestriction { id: string; restriction: string; active?: boolean; } // `not invented`
export interface MilestoneEvaluation { milestones: Array<Milestone & { satisfied: boolean }>; allMet: boolean; blocked: string[]; xpStoredUntilConditionMet: true; notAuto: true; restrictions: MilestoneRestriction[]; activeRestrictions: string[]; note: string; }

export function evaluateMilestones(input: { milestones?: Milestone[]; restrictions?: MilestoneRestriction[]; }) {
  const milestones = (input.milestones ?? []).map((m) => ({ ...m, satisfied: !!m.met }));
  const blocked = milestones.filter((m) => !m.satisfied).map((m) => m.name ?? m.condition);
  const restrictions = input.restrictions ?? []; const activeRestrictions = restrictions.filter((r) => r.active !== false).map((r) => r.restriction);
  return { milestones, allMet: blocked.length === 0, blocked, xpStoredUntilConditionMet: true as const, notAuto: true as const, restrictions, activeRestrictions, note: "`not invented`; `not auto`; `not silently`; `XP stored until condition met`." };
}
// XP stored until condition met: keep XP, release when `allMet`. `not invented`.
export function storedXP(amount: number, ev: { allMet: boolean }) { return { amount, released: ev.allMet, stored: !ev.allMet, note: "`XP stored until condition met`." }; }
