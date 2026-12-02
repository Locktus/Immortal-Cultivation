import { z } from "zod";

const talentRollBonusSchema = z.number().int().min(0).max(8)
  .refine((value) => [0, 1, 2, 3, 5, 8].includes(value));

// Core Rulebook Ch.2 & Ch.12: Advantage/Pressure sources never stack; Advantage + Pressure cancel.
// Keep `condition` for simple requests; `advantageSources`/`pressureSources` record every named source.
const conditionSourceSchema = z.string().trim().min(1).max(80);
const advantageSourcesSchema = z.array(conditionSourceSchema).max(8).optional().default([]);
const pressureSourcesSchema = z.array(conditionSourceSchema).max(8).optional().default([]);

const coreRollFieldsSchema = z.object({
  rollTypeId: z.literal("core-roll").default("core-roll"),
  characterId: z.string().uuid().optional(),
  description: z.string().trim().max(500).optional(),
  stat: z.enum(["strength", "agility", "willpower"]),
  statRank: z.number().int().min(1).max(7),
  statOverflow: z.number().int().min(0).optional().default(0),
  statHalfRank: z.boolean().optional().default(false),
  realmBonus: z.number().int().min(1).max(28),
  talentBonus: talentRollBonusSchema,
  talentHalfRank: z.boolean().optional().default(false),
  otherModifier: z.number().int().min(-20).max(20).optional().default(0),
  difficultyNumber: z.number().int().min(1).max(100),
  condition: z.enum(["NORMAL", "ADVANTAGE", "PRESSURE"]).optional().default("NORMAL"),
  advantageSources: advantageSourcesSchema,
  pressureSources: pressureSourcesSchema,
  visibility: z.enum(["PUBLIC", "PRIVATE"])
});

export const CoreRollSchema = coreRollFieldsSchema;
export const SocketCoreRollSchema = coreRollFieldsSchema.extend({ campaignId: z.string().uuid() });

const percentageBonusSchema = z.object({
  source: z.string().trim().min(1).max(80),
  percent: z.number().finite().min(0).max(100)
});

const combatMultiplierSchema = z.object({
  source: z.string().trim().min(1).max(80),
  multiplier: z.number().finite().min(0.1).max(10)
});

export const CombatSideSchema = z.object({
  name: z.string().trim().min(1).max(80),
  statRank: z.number().int().min(1).max(7),
  statOverflow: z.number().int().min(0).optional().default(0),
  realmBonus: z.number().int().min(1).max(28),
  percentageBonuses: z.array(percentageBonusSchema).max(8),
  multipliers: z.array(combatMultiplierSchema).max(8),
  flatModifier: z.number().int().min(-20).max(100),
  attackSpeedRank: z.number().int().min(1).max(20),
  damageRank: z.number().int().min(1).max(20),
  condition: z.enum(["NORMAL", "ADVANTAGE", "PRESSURE"]),
  advantageSources: advantageSourcesSchema,
  pressureSources: pressureSourcesSchema
});

const combatClashFieldsSchema = z.object({
  rollTypeId: z.literal("combat-clash"),
  characterId: z.string().uuid().optional(),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  attacker: CombatSideSchema,
  defender: CombatSideSchema,
  realmAdvantageSide: z.enum(["NONE", "ATTACKER", "DEFENDER"]),
  realmGap: z.number().int().min(0).max(2)
});

function validateRealmGap(request: z.infer<typeof combatClashFieldsSchema>, context: z.RefinementCtx) {
  if ((request.realmAdvantageSide === "NONE") !== (request.realmGap === 0)) {
    context.addIssue({ code: "custom", message: "Choose a realm gap only when one side has the higher realm." });
  }
}

export const CombatClashSchema = combatClashFieldsSchema.superRefine(validateRealmGap);
export const SocketCombatClashSchema = combatClashFieldsSchema.extend({
  campaignId: z.string().uuid()
}).superRefine(validateRealmGap);

export type CoreRollRequest = z.infer<typeof CoreRollSchema>;
export type CombatClashRequest = z.infer<typeof CombatClashSchema>;