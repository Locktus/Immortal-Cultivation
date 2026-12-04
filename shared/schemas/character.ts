import { z } from "zod";
import { CharacterCreationStatusSchema, CharacterRulesStatusSchema, CharacterDraftStateSchema } from "./character-draft.js";
import { ClaimSchema } from "./catalog-item.js";
import { CharacterSheetDataSchema } from "./character-sheet.js";

// P1.15 / P1.16 — canonical `Character` + validated `characterData` (Core Ch.4/5; shared `RankedValue`; `not invented`).
// P1.15 is a superset; current server `characterData` free JSON + `creation` + `progression` validated; unknown keys rejected (`.strict()`).
// `rulesVersion`. `CharacterHistory`. `not silently change`. 

const RankedValueSchema = z.object({
  rank: z.number().int().min(1), half: z.boolean(), overflow: z.number().int().min(0).optional().default(0)
});

const ConditionSchema = z.object({ name: z.string().trim().min(1).max(80), note: z.string().trim().max(500).optional(), source: z.string().trim().max(120).optional() }).or(z.string().trim().max(80));

export const ProgressionSchema = z.object({
  insight: z.number().int().min(0).optional(),
  xp: z.number().int().min(0).optional(),
  stage: z.string().trim().max(100).optional(),
  stageXPProgress: z.number().int().min(0).optional(),
  spiritDCR: z.number().min(0).optional(),
  bodyDCR: z.number().min(0).optional(),
  vitalityEnergy: z.number().int().min(0).optional(),
  // `historyDescription` accepted inbound, not stored; `realm`/`stageXP` canonical = P4; not invented
}).strict();

export const CreationSchema = z.object({
  status: CharacterCreationStatusSchema,
  currentStep: z.number().int().min(0),
  completedSteps: z.array(z.number().int().min(0)),
  identity: z.object({ name: z.string(), age: z.string().optional(), description: z.string().optional(), appearance: z.string().optional() }).passthrough(),
  rulesStatus: CharacterRulesStatusSchema,
  draft: z.record(z.unknown()).optional(),
  rulesVersion: z.string().trim().max(60).optional(),
  rulesStatusNote: z.string().optional()
}).passthrough(); // `COMPLETE` + `draft` re-validated server-side `calculateCharacterCreation`; no invented

// Canonical validated `characterData`. Known fields are typed; UNKNOWN KEYS ARE ALLOWED (`.passthrough()`)
// so players/GMs can add custom attributes, sections, techniques, equipment slots, custom properties, etc.
// WITHOUT a database migration or source change (docs/WireFrame/UI_Implementation.md §2 + §9).
// The extensible character sheet lives in `sheet`. (`PENDING_RULE_APPROVAL`/`COMPLETE`.)
export const CharacterDataSchema = z.object({
  description: z.string().optional(),
  creation: CreationSchema.optional(),
  progression: ProgressionSchema.optional(),
  combatState: z.record(z.unknown()).optional(), // P1.15/P5 canonical; not invented; validated
  conditions: z.array(ConditionSchema).max(64).optional(),
  claims: z.array(ClaimSchema).max(64).optional(),
  realm: z.record(z.unknown()).optional(), // spirit + body; `REALM_BONUS`; canonical P4; not invented
  core: z.record(RankedValueSchema).optional(), // strength/agility/willpower `RankedValue`
  talents: z.record(z.unknown()).optional(), // 8 + Weapon Specialty + half; `Supreme` ceiling creation; not invented
  identity: z.record(z.unknown()).optional(),
  notes: z.string().max(5000).optional(),
  rulesVersion: z.string().trim().max(60).optional(),
  sheet: CharacterSheetDataSchema.optional(), // extensible sheet data: custom fields/sections/resources/techniques/equipment/inventory/history
  // `equipment`,`weaponProficiency`,`techniques`,`arts`,`spells`,`bodyManual`,`wealth`,`crafting`,`treasures`,`history` canonical = P2/P5/P6/P8; not invented
}).passthrough();

export const CharacterSchema = z.object({
  id: z.string().trim().min(1),
  ownerId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(80),
  characterData: CharacterDataSchema,
  rulesVersion: z.string().trim().max(60).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional()
});

export type Character = z.infer<typeof CharacterSchema>;
export type CharacterData = z.infer<typeof CharacterDataSchema>;
