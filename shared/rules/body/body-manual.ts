// P6.9 — `BodyManual` model + rules (Body Cultivator Manual Part III full; nothing invented; `not silently`; `not invented`).
import { BODY_STAGES, BODY_STAGE_MATCH, type BodyStage, type Realm } from "../cultivation/realms.js";

export interface BodyManual { id?: string; name?: string; stage?: BodyStage; sections?: string[]; note?: string; }
export const BODY_MANUAL_PART_III = true; // `not invented`
export const BODY_STAGE_LIST = BODY_STAGES; export const BODY_STAGE_MATCH_TABLE = BODY_STAGE_MATCH;
export function bodyManual(input?: BodyManual) { return { ...input, stage: input?.stage ?? null, sections: input?.sections ?? [], partIII: BODY_MANUAL_PART_III, bodyRealm: input?.stage ? BODY_STAGE_MATCH[input.stage] ?? null : null, notInvented: true }; }
export type { BodyStage, Realm };
