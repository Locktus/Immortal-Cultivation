// P1.14 — `rulesVersion` registry + bump policy (Core Ch.7.4; repo "Rules versioning"; `CONFLICT_REGISTER`; nothing invented).
// Record rules version used when a character is created/substantially updated; NOT silently change existing character data;
// future migration/recalculation deliberate + reviewable; `CharacterHistory`; conflicts flagged. 

export const CORE_RULEBOOK_FINAL = "core-rulebook-final";
export const CODEX_WORKING_DRAFT_SOURCE_EXTRACTED = "codex-working-draft-source-extracted";
export const CORE_RULES_VERSION = CORE_RULEBOOK_FINAL; // rolls/cultivation source recorded
export const CHARACTER_RULES_VERSION = CODEX_WORKING_DRAFT_SOURCE_EXTRACTED; // character creation catalog version (Codex working draft)
export const BODY_MANUAL_PLAYTEST = "body-cultivator-manual-playtest"; // Body governs body where conflicts; playtest; not invented

export const RULES_VERSIONS = {
  CORE_RULEBOOK_FINAL,
  CODEX_WORKING_DRAFT_SOURCE_EXTRACTED,
  BODY_MANUAL_PLAYTEST,
  // docs/game_rules verified extracts
  "dice-and-roll": "core-rulebook-final",
  "character-creation": CODEX_WORKING_DRAFT_SOURCE_EXTRACTED,
  "body-cultivation": BODY_MANUAL_PLAYTEST
} as const;

export const CURRENT_RULES_VERSION = CORE_RULEBOOK_FINAL;
export const CURRENT_CHARACTER_RULES_VERSION = CHARACTER_RULES_VERSION;

// Bump policy: no silent change; new rulesVersion on rules updates; `not silently change existing character data`;
// `CharacterHistory`; `rulesVersion` recorded; `UNRESOLVED`/`GM_RULING`/`HOUSE_RULE` recorded. 
export const RULES_VERSION_BUMP_POLICY = {
  notSilentlyChangeExistingCharacters: true,
  recordRulesVersionOnCreationAndSubstantialUpdate: true,
  futureMigrationDeliberateAndReviewable: true,
  historyRecorded: true
} as const;
