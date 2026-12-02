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

// Canonical character-creation types live in shared/rules/character/character-draft.ts (C22).
// Re-exported here for a stable `@immortal-cultivation/shared/types` import path; no divergent duplicates.
export type {
  CharacterCreationStatus,
  CharacterRulesStatus,
  CharacterDraftState,
  CharacterDraftIdentity,
  CharacterCreationState
} from "../rules/character/character-draft.js";
