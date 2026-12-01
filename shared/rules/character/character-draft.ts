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
export type CharacterRulesStatus = "NOT_REVIEWED" | "SOURCE_IDENTIFIED" | "RULE_EXTRACTED";

export interface CharacterDraftState {
  status: "DRAFT";
  currentStep: number;
  completedSteps: number[];
  identity: {
    name: string;
    age?: string;
    description?: string;
    appearance?: string;
  };
  rulesStatus: CharacterRulesStatus;
}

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
