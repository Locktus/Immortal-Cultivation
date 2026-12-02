// P10.1 — `Ruleset`/`RulesVersion`. `CORE_RULEBOOK_FINAL`,`CHARACTER_RULES_VERSION`,`BODY_MANUAL_PLAYTEST`. `not invented`. `not silently`. `rulesVersion`.
import { CORE_RULEBOOK_FINAL } from "./rules-version.js";
// `not invented`.
export const RULESET_CORE_RULEBOOK_FINAL = CORE_RULEBOOK_FINAL; export const CORE_RULEBOOK_FINAL_SOURCE = CORE_RULEBOOK_FINAL; // `not invented`
export interface Ruleset { id?: string; name?: string; version?: string; sources?: string[]; codexGoverns?: boolean; bodyManualPlaytest?: boolean; } // `not invented`
