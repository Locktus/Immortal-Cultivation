// P3.11 — Fiction-first flag + recorded ruling + no roll if trivial/fiction settles + GM ruling store (Core Rulebook Ch.2; nothing invented).
// `not a roll when trivial/fiction settles`. Recorded rulings are honest logs, not auto mechanics. `GM ruling` store. `UNRESOLVED`/`GM_RULING`.

export type FictionFirst = "TRIVIAL_NO_ROLL" | "FICTION_SETTLES" | "ROLL_REQUIRED" | "GM_RULING";
export interface FictionFirstAssessment { fictionFirst: FictionFirst; requiresRoll: boolean; noRollReason?: string; }
export function assessFictionFirst(input: { trivial?: boolean; fictionSettles?: boolean; suggestsRoll?: boolean; trivialOrFictionSettles?: boolean }): FictionFirstAssessment {
  if (input.trivialOrFictionSettles || input.trivial) return { fictionFirst: "TRIVIAL_NO_ROLL", requiresRoll: false, noRollReason: "Trivial: no roll." };
  if (input.fictionSettles) return { fictionFirst: "FICTION_SETTLES", requiresRoll: false, noRollReason: "Fiction already settles outcome." };
  return { fictionFirst: "ROLL_REQUIRED", requiresRoll: true };
}

// Recorded GM ruling (`not invented`; not auto-applied; `PENDING_RULE_APPROVAL`/`GM_RULING` flag). 
export interface GmRuling { id: string; createdAt: string; ruling: string; rationale?: string; rollType?: string; context?: string; byUserId?: string; status: "GM_RULING"; }
export type GmRulingInput = Omit<GmRuling, "id" | "createdAt" | "status">;
let _seq = 0;
export function makeGmRuling(input: GmRulingInput, now: Date = new Date()): GmRuling {
  _seq += 1;
  return { id: `ruling-${now.getTime()}-${_seq}`, createdAt: now.toISOString(), ruling: input.ruling, rationale: input.rationale, rollType: input.rollType, context: input.context, byUserId: input.byUserId, status: "GM_RULING" };
}
