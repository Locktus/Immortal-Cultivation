import { z } from "zod";

// P1.11 — Canonical `CatalogItem` schema (Pavilion + Core Ch.8/9/10 + Body Manuals + equipment/treasure/NPC/horde).
// No invented mechanics; `UNRESOLVED`/`GM_RULING`/`HOUSE_RULE`/`PLACEHOLDER`; `RULE_EXTRACTED`; `rulesVersion`; `source`; `claims`.
// `Claim`/`ClaimEffect` shape = P1.12.

export const CatalogKindSchema = z.enum([
  "cultivation-technique", "martial-art", "spell", "body-manual", "equipment", "treasure", "elixir", "npc", "antagonist", "horde", "other"
]);
export const GradeSchema = z.enum(["Mortal", "Spirit", "Earth", "Heaven", "Saint"]);
export const MasterySchema = z.enum(["Untrained", "Basic", "Proficient", "Expert", "Master", "Grandmaster"]);
export const RulesProvenanceSchema = z.enum([
  "NOT_REVIEWED", "SOURCE_IDENTIFIED", "RULE_EXTRACTED", "RULE_VERIFIED", "GM_RULING", "HOUSE_RULE", "UNRESOLVED", "PLACEHOLDER"
]);

export const ClaimEffectSchema = z.object({
  kind: z.string().trim().min(1).max(60), // stat/talent/half/realm/SE/Stamina/DCR/PL/... (P1.12); `not invented`
  target: z.string().trim().max(60).optional(),
  value: z.number().finite().optional(),
  text: z.string().trim().max(2000).optional()
}); // refined in P1.12

export const ClaimSchema = z.object({
  id: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(2000), // "description is mechanics"; fiction-first claim
  hardRule: z.boolean().default(false), // hard rule vs GM-adjudicated
  effects: z.array(ClaimEffectSchema).max(32).default([]),
  restrictions: z.array(z.string().trim().max(500)).max(32).default([]),
  source: z.string().trim().max(200).optional()
});

export const StageGiftSchema = z.object({
  realm: z.string().trim().min(1).max(80),
  path: z.string().trim().max(2000), // "Path" how technique meets realm (Pavilion)
  gift: z.string().trim().max(2000), // passive or active + SE; `not invented`
  passive: z.boolean().default(true),
  seCostRange: z.tuple([z.number(), z.number()]).optional(),
  milestone: z.string().trim().max(1000).optional(),
  milestoneRestriction: z.string().trim().max(1000).optional()
});

export const CatalogItemSchema = z.object({
  id: z.string().trim().min(1).max(120),
  kind: CatalogKindSchema,
  name: z.string().trim().min(1).max(200),
  source: z.string().trim().max(200).default("docs/reference"), // provenance; `not invented`
  rulesVersion: z.string().trim().max(60).default("core-rulebook-final"),
  provenance: RulesProvenanceSchema.default("UNRESOLVED"),
  rulesStatus: z.enum(["NOT_REVIEWED", "SOURCE_IDENTIFIED", "RULE_EXTRACTED"]).default("NOT_REVIEWED"),

  grade: GradeSchema.optional(),
  martialTier: GradeSchema.optional(),
  spellRank: z.number().int().min(1).max(7).optional(),
  element: z.string().trim().max(60).optional(),
  type: z.string().trim().max(80).optional(), // Spirit Technique / Unarmed / Dual / body manual...

  baseRate: z.number().optional(), // technique base; body=1.0
  realmCeiling: z.string().trim().max(80).optional(),
  combatBonus: z.number().int().min(0).max(20).optional(),
  flatModifier: z.number().int().optional(),
  seCost: z.tuple([z.number(), z.number()]).optional(), // range; reduced by mastery from base
  casting: z.string().trim().max(80).optional(),
  requirements: z.array(z.string().trim().max(500)).max(32).default([]),
  restrictions: z.array(z.string().trim().max(500)).max(32).default([]),
  attunementRequired: z.boolean().default(false),
  compatibility: z.array(z.string().trim().max(500)).max(32).default([]),
  provenanceText: z.string().trim().max(2000).optional(),

  stageGifts: z.array(StageGiftSchema).max(32).default([]),
  milestones: z.array(z.string().trim().max(1000)).max(32).default([]),
  mastery: MasterySchema.optional(),
  masteryTexts: z.record(z.string()).default({}),
  moves: z.array(z.string().trim().max(1000)).max(64).default([]),
  supportType: z.boolean().default(false), // support art (no action; SE; not primary; not stacked same quality)
  dual: z.boolean().default(false),
  claims: z.array(ClaimSchema).max(64).default([]),

  // body manual (Body; Part III; not invented)
  routine: z.string().trim().max(2000).optional(),
  requiredEffect: z.string().trim().max(1000).optional(),
  gift: z.string().trim().max(1000).optional(),
  bodyGradeCeiling: z.string().trim().max(80).optional(),
  earnedPhysique: z.string().trim().max(120).optional(),

  description: z.string().trim().max(5000).default("")
}).strict();

export type CatalogItem = z.infer<typeof CatalogItemSchema>;
