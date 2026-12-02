import { z } from "zod";
import {
  CHARACTER_CREATION_STATUSES,
  CHARACTER_CREATION_STEPS,
  CHARACTER_RULES_STATUSES
} from "../rules/character/character-draft.js";

// Shared Zod validation for character-creation draft state (C22). No invented mechanics; workflow/provenance only.

export const CharacterCreationStatusSchema = z.enum(CHARACTER_CREATION_STATUSES);
export const CharacterRulesStatusSchema = z.enum(CHARACTER_RULES_STATUSES);
export const CharacterCreationStepSchema = z.enum(CHARACTER_CREATION_STEPS);

export const CharacterDraftIdentitySchema = z.object({
  name: z.string(),
  age: z.string().optional(),
  description: z.string().optional(),
  appearance: z.string().optional()
});

export const CharacterDraftStateSchema = z.object({
  status: CharacterCreationStatusSchema,
  currentStep: z.number().int().min(0).max(CHARACTER_CREATION_STEPS.length - 1),
  completedSteps: z.array(z.number().int().min(0).max(CHARACTER_CREATION_STEPS.length - 1)),
  identity: CharacterDraftIdentitySchema,
  rulesStatus: CharacterRulesStatusSchema
});

// Backwards-compatible alias.
export const CharacterCreationStateSchema = CharacterDraftStateSchema;

export type CharacterDraftStateInput = z.infer<typeof CharacterDraftStateSchema>;
