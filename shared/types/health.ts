export type HealthStatus = "ok";

export interface HealthResponse {
  status: HealthStatus;
  timestamp: string;
}

export interface SafeUser {
  id: string;
  email: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

export type CharacterCreationStatus = "DRAFT" | "PENDING_RULE_APPROVAL";

export interface CharacterCreationState {
  status: CharacterCreationStatus;
  currentStep: number;
  completedSteps: number[];
  identity: {
    name: string;
    age?: string;
    description?: string;
    appearance?: string;
  };
  rulesStatus: "NOT_REVIEWED" | "SOURCE_IDENTIFIED" | "RULE_EXTRACTED";
}
