// Canonical character-creation draft state (shared across server, client, and tests).
// No invented game mechanics: this models workflow state only; rulesStatus tracks provenance.

export const CHARACTER_CREATION_STEPS = [
  "Identity",
  "Background",
  "Physique",
  "Attributes",
  "Talents",
  "Cultivation",
  "TechniquesAndManuals",
  "Equipment",
  "Review"
] as const;

export type CharacterCreationStep = (typeof CHARACTER_CREATION_STEPS)[number];

// Workflow status (Core Rulebook Ch.5; repo phase discipline; no invented states).
export const CHARACTER_CREATION_STATUSES = ["DRAFT", "PENDING_RULE_APPROVAL", "COMPLETE"] as const;
export type CharacterCreationStatus = (typeof CHARACTER_CREATION_STATUSES)[number];

// Rules provenance (COPILOT instructions; docs/game_rules "Framework" statuses).
export const CHARACTER_RULES_STATUSES = ["NOT_REVIEWED", "SOURCE_IDENTIFIED", "RULE_EXTRACTED"] as const;
export type CharacterRulesStatus = (typeof CHARACTER_RULES_STATUSES)[number];

export interface CharacterDraftIdentity {
  name: string;
  age?: string;
  description?: string;
  appearance?: string;
}

export interface CharacterDraftState {
  status: CharacterCreationStatus;
  currentStep: number;
  completedSteps: number[];
  identity: CharacterDraftIdentity;
  rulesStatus: CharacterRulesStatus;
}

// Backwards-compatible alias used across docs/code.
export type CharacterCreationState = CharacterDraftState;

export function createCharacterDraftState(identityName = ""): CharacterDraftState {
  return {
    status: "DRAFT",
    currentStep: 0,
    completedSteps: [],
    identity: { name: identityName },
    rulesStatus: "NOT_REVIEWED"
  };
}

export function isCharacterCreationStepIndex(value: number) {
  return Number.isInteger(value) && value >= 0 && value < CHARACTER_CREATION_STEPS.length;
}

export function isCharacterCreationStatus(value: unknown): value is CharacterCreationStatus {
  return typeof value === "string" && (CHARACTER_CREATION_STATUSES as readonly string[]).includes(value);
}

export function isCharacterRulesStatus(value: unknown): value is CharacterRulesStatus {
  return typeof value === "string" && (CHARACTER_RULES_STATUSES as readonly string[]).includes(value);
}
