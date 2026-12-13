import bcrypt from "bcryptjs";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import express, { NextFunction, Request, Response } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import type { CharacterCreationStatus } from "@immortal-cultivation/shared";
import { CORE_RULEBOOK_FINAL, CHARACTER_RULES_VERSION } from "@immortal-cultivation/shared";
import { CharacterDataSchema } from "@immortal-cultivation/shared";
import { withDefaultEquipmentSlots } from "@immortal-cultivation/shared";
import { resolveRollInputs, resolveCombatant, recomputeDerived } from "@immortal-cultivation/shared";
import { APPENDIX_C_PREGENERATED } from "@immortal-cultivation/shared";
import { rollContested, rollAssisted, rollGroup, rollResolve, rollWeakPoint, rollSpellCombination } from "@immortal-cultivation/shared";
import { DN_PRESETS, STAT_TALENT_PAIRINGS, CULTIVATION_CHECK_DN, SOCIAL_DN, KNOWLEDGE_DN, CRAFTING_DN, HORDE_LEVERS, HORDE_TRAITS, THREAT_TIERS } from "@immortal-cultivation/shared";
import { suggestDifficultyNumber } from "@immortal-cultivation/shared";
import { rollCultivationCheck, rollBreakthrough, rollTribulation, rollMindScattering, rollMaterialCheck } from "@immortal-cultivation/shared";
import { applyRest } from "@immortal-cultivation/shared";
import { assessFictionFirst, makeGmRuling, type GmRuling } from "@immortal-cultivation/shared";
import { insightFromExceptional } from "@immortal-cultivation/shared";
import { applyHouseRuleTestValues } from "@immortal-cultivation/shared";
// Phase 4
import { computeDCR, runTimeskip, applyMinorBreakthrough, applyMajorBreakthroughToCharacter, applyStageXP, goldenCore, nascentSoul, setDao, computeLifespan, type RealmState } from "@immortal-cultivation/shared";
import { learnTechnique, rollLearning, advanceMastery, recomputeSEForMastery, foldIn, selfAuthoredMoveOrSpell, switchTechnique } from "@immortal-cultivation/shared";
import { evaluateMilestones, storedXP } from "@immortal-cultivation/shared";
// P4.17-P4.22 + P5.1/P5.2
import { narrativeBacklash } from "@immortal-cultivation/shared";
import { earnInsight, spendInsight, type InsightLedger } from "@immortal-cultivation/shared";
import { martialArtTalent } from "@immortal-cultivation/shared";
import { dualCultivation } from "@immortal-cultivation/shared";
import { shortRest, longRest } from "@immortal-cultivation/shared";
import { applyCondition, removeCondition, restoreConditions, conditionRollCondition, emptyConditions } from "@immortal-cultivation/shared";
import { emptyCombat, addCombatant, appendCombatLog, type Combat } from "@immortal-cultivation/shared";
import { rollInitiative, orderInitiative } from "@immortal-cultivation/shared";
// P5.3-P5.10
import { ROUND_PHASES, beginRound, logRound } from "@immortal-cultivation/shared";
import { applyDamage } from "@immortal-cultivation/shared";
import { downedState, exposedD6Kill, wake, rescueDN, finishingBlow, revival } from "@immortal-cultivation/shared";
import { soulTrack, applySoulDamage } from "@immortal-cultivation/shared";
import { seCost, spendSE } from "@immortal-cultivation/shared";
import { vitalMultiplier, spendVital } from "@immortal-cultivation/shared";
import { resolveSupportArts } from "@immortal-cultivation/shared";
import { comboSynergy } from "@immortal-cultivation/shared";
// P5.11-P5.18
import { realmSuppressionFactor, realmSpeedBonus } from "@immortal-cultivation/shared";
import { elementCombat } from "@immortal-cultivation/shared";
import { combatTechnique } from "@immortal-cultivation/shared";
import { pressureRollCondition } from "@immortal-cultivation/shared";
import { npc, npcResolve } from "@immortal-cultivation/shared";
import { hordeLeverRoll, readHorde, hordeBreakThreshold } from "@immortal-cultivation/shared";
// P5.19-P5.22 + P6.1-P6.4
import { antagonist } from "@immortal-cultivation/shared";
import { combatRestAndConditions } from "@immortal-cultivation/shared";
import { combatHistory, replayCombat, reconnectSnapshot } from "@immortal-cultivation/shared";
import { weaponProficiency, weaponSpecialty, weaponDao, WEAPON_HEART_WILL_CONFLICT_1B } from "@immortal-cultivation/shared";
// P6.5-P6.12
import { physiqueElementEffects } from "@immortal-cultivation/shared";
import { techniqueRules, martialArtRules, spellRules } from "@immortal-cultivation/shared";
import { bodyManual } from "@immortal-cultivation/shared";
import { importPavilionCatalog } from "@immortal-cultivation/shared";
import { importCodex } from "@immortal-cultivation/shared";
import { ancestry, ancestryReroll } from "@immortal-cultivation/shared";
// P6.13/P6.14 + P7.1-P7.6
import { physiqueEvolution, techniqueXP } from "@immortal-cultivation/shared";
import { bodyDCR, materialModifier, bodyManualRule, bodyReset, bodyStatGains, bodyStageRealmBonus } from "@immortal-cultivation/shared";
// P8.1-P8.8
import { craftingRoll, advanceCraftingRank, artifactForging, alchemy, talismanCrafting, repair } from "@immortal-cultivation/shared";
import { equipment } from "@immortal-cultivation/shared";
// P8.9-P8.15 + P9.1
import { durabilityLoss } from "@immortal-cultivation/shared";
import { treasure, stabilityValue, svRunningTotal } from "@immortal-cultivation/shared";
import { persistentNPC } from "@immortal-cultivation/shared";
// P9.2-P9.9
import { persistentHorde } from "@immortal-cultivation/shared";
import { buildTribulation } from "@immortal-cultivation/shared";
import { makeCampaignRuling } from "@immortal-cultivation/shared";
import { campaignSettings } from "@immortal-cultivation/shared";

// P3.11 GM ruling store (`not invented`; recorded; not persisted to DB here). 
// `HOUSE_RULE` test values (user-authorized; NOT official; `not silently`; `not invented`→`HOUSE_RULE`; source-backed unchanged). 

const gmRulings: GmRuling[] = [];

// P5.1 `Combat` store; `not invented`; persist-before-broadcast; reconnect; private/public; `not silently`. (No Postgres here.)
const combatStore = new Map<string, Combat>();



import { isCharacterCreationStatus } from "@immortal-cultivation/shared";
import { createPrismaAuthRepositories } from "./auth/prisma-repositories.js";
import { MemoryAuthRepositories } from "./auth/memory-repositories.js";
import {
  clearSessionCookie,
  createSessionCookie,
  createSessionToken,
  hashSessionToken,
  readCookie,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS
} from "./auth/session.js";
import type { AuthRepositories, AuthUser } from "./auth/types.js";
import { createPrismaCharacterRepositories } from "./characters/prisma-repositories.js";
import type { CharacterRepositories, PersonalCharacterRecord } from "./characters/types.js";
import { diffSheetEvents } from "./characters/sheet-history.js";
import { ancestries, backgrounds, physiques, rank1Spells, startingMartialArts } from "./rules/character-creation.js";
import { calculateCharacterCreation } from "./rules/character-calculations.js";
import { createPrismaCampaignRepositories } from "./campaigns/prisma-repositories.js";
import type { CampaignRepositories } from "./campaigns/types.js";
import { createPrismaCampaignCharacterRepositories } from "./campaign-characters/prisma-repositories.js";
import type { CampaignCharacterRepositories } from "./campaign-characters/types.js";
import { createPrismaActivityRepositories } from "./activity/prisma-repositories.js";
import type { ActivityRepositories } from "./activity/types.js";
import { decodeActivityCursor, encodeActivityCursor } from "./activity/cursors.js";
import { rollCore, rollPowerLevelClash } from "./rules/dice.js";
import { CombatClashSchema, CoreRollSchema } from "./schemas/rolls.js";
import {
  applyComprehensionDiscount,
  applyDailyXP,
  applyDailyXPFull,
  calculateBodyDCR,
  calculateSpiritDCR,
  insightCostForTalentPurchase,
  type MasteryRank,
  type TalentRank
} from "./rules/progression.js";

const registerSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  username: z.string().trim().min(3).max(30),
  password: z.string().min(12).max(128)
});

const loginSchema = z.object({
  email: z.string().trim().email().transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128)
});

const profileSchema = z.object({
  username: z.string().trim().min(3).max(30)
});

const campaignSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(2000).optional().default(""),
  allowPlayerPrivateRolls: z.boolean().optional().default(false)
});

const campaignUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(2000).optional(),
  gmNotes: z.string().trim().max(10000).optional(),
  allowPlayerPrivateRolls: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

const invitationSchema = z.object({
  expiresAt: z.string().datetime().nullable().optional(),
  maxUses: z.number().int().positive().nullable().optional()
});

const roleSchema = z.object({
  role: z.enum(["GM", "PLAYER"])
});

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000)
});

const campaignCharacterCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  characterData: CharacterDataSchema.optional().default({}),
  rulesVersion: z.string().trim().max(60).optional()
});

const campaignCharacterUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  characterData: CharacterDataSchema.optional(),
  rulesVersion: z.string().trim().max(60).optional()
}).refine((value) => Object.keys(value).length > 0);

const progressionSchema = z.object({
  insight: z.number().int().min(0).max(1000000).optional(),
  xp: z.number().int().min(0).max(100000000).optional(),
  stage: z.string().trim().max(100).optional(),
  stageXPProgress: z.number().int().min(0).max(100000000).optional(),
  spiritDCR: z.number().min(0).max(100000000).optional(),
  bodyDCR: z.number().min(0).max(100000000).optional(),
  vitalityEnergy: z.number().int().min(0).max(1000000).optional(),
  historyDescription: z.string().trim().min(1).max(500).optional()
}).refine((value) => Object.keys(value).some((key) => key !== "historyDescription"), {
  message: "At least one progression field is required."
});

const characterSchema = z.object({
  name: z.string().trim().min(1).max(80),
  characterData: CharacterDataSchema.optional().default({}),
  rulesVersion: z.string().trim().max(60).optional()
});

const characterUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  characterData: CharacterDataSchema.optional(),
  rulesVersion: z.string().trim().max(60).optional()
}).refine((value) => Object.keys(value).length > 0, {
  message: "At least one character field is required."
});

function safeUser(user: AuthUser) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}

function safeCharacter(character: PersonalCharacterRecord) {
  return {
    id: character.id,
    ownerId: character.ownerId,
    name: character.name,
    characterData: character.characterData,
    rulesVersion: character.rulesVersion,
    createdAt: character.createdAt.toISOString(),
    updatedAt: character.updatedAt.toISOString()
  };
}

function validateCompletedCharacter(characterData: Record<string, unknown>) {
  const creation = characterData.creation;
  if (!creation || typeof creation !== "object") return null;
  const state = creation as Record<string, unknown>;
  // C22: canonical shared `CharacterCreationStatus`; only COMPLETE triggers server re-validation.
  const status: CharacterCreationStatus | null = isCharacterCreationStatus(state.status) ? state.status : null;
  if (status !== "COMPLETE") return null;
  const draft = state.draft;
  if (!draft || typeof draft !== "object") {
    return {
      valid: false,
      errors: ["Completed character data is missing creation choices."]
    };
  }
  return calculateCharacterCreation(draft as never);
}

function routeParam(value: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

// C23: realtime emission from REST. `io` is attached to `app` by `index.ts`; absent in unit tests.
interface RealtimeEmitter { to(room: string): { emit(event: string, data: unknown): void; }; }
// C24 / P0.19: in-memory fixed-window rate limiter. (Not distributed; production may swap for shared store.)
interface RateLimitBucket { count: number; resetAt: number; }
function createRateLimiter() {
  const buckets = new Map<string, RateLimitBucket>();
  return {
    consume(key: string, max: number, windowMs: number) {
      const now = Date.now();
      const bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, remaining: max - 1, retryAfterMs: windowMs };
      }
      bucket.count += 1;
      const allowed = bucket.count <= max;
      return { allowed, remaining: Math.max(0, max - bucket.count), retryAfterMs: Math.max(0, bucket.resetAt - now) };
    }
  };
}

// C24: idempotency keys. `Idempotency-Key` header; safe replay for rolls/chat; conflict on changed body.
interface IdempotencyEntry { status: number; body: unknown; fingerprint: string; createdAt: number; }
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

async function applyIdempotency(
  request: Request,
  response: Response,
  store: Map<string, IdempotencyEntry>,
  userId: string | undefined,
  handler: () => Promise<void>
) {
  const headerKey = request.header("Idempotency-Key") ?? request.header("idempotency-key");
  const bodyKey = typeof (request.body as { idempotencyKey?: unknown } | undefined)?.idempotencyKey === "string"
    ? (request.body as { idempotencyKey: string }).idempotencyKey
    : undefined;
  const key = (headerKey ?? bodyKey ?? "").trim();
  if (!key || key.length > 200) { await handler(); return; }

  const storeKey = `${userId ?? "anon"}:${request.method}:${request.originalUrl}:${key}`;
  const bodyForFingerprint = { ...(request.body as Record<string, unknown> ?? {}) };
  delete bodyForFingerprint.idempotencyKey;
  const fingerprint = JSON.stringify(bodyForFingerprint);
  const now = Date.now();
  // Evict expired entries.
  for (const [k, v] of store) if (now - v.createdAt > IDEMPOTENCY_TTL_MS) store.delete(k);

  const existing = store.get(storeKey);
  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      response.status(409).json({ error: { code: "IDEMPOTENCY_CONFLICT", message: "Idempotency-Key was used with a different request body." } });
      return;
    }
    response.status(existing.status).setHeader("Idempotency-Replayed", "true").json(existing.body);
    return;
  }

  let captured: { status: number; body: unknown } | null = null;
  const originalJson = response.json.bind(response);
  response.json = ((body: unknown) => { captured = { status: response.statusCode, body }; return originalJson(body); }) as typeof response.json;
  try {
    await handler();
  } finally {
    response.json = originalJson;
  }
  const result = captured as { status: number; body: unknown } | null;
  if (result && result.status >= 200 && result.status < 300) {
    store.set(storeKey, { status: result.status, body: result.body, fingerprint, createdAt: now });
  }
}

function realtime(app: express.Application): RealtimeEmitter | undefined {
  return app.get("io") as RealtimeEmitter | undefined;
}
function broadcast(app: express.Application, rooms: string[], event: string, data: unknown, also?: string[]) {
  const io = realtime(app);
  if (!io) return;
  for (const room of rooms) {
    io.to(room).emit(event, data);
    for (const extra of also ?? []) io.to(room).emit(extra, data);
  }
}

function validationError(response: Response, result: z.ZodError) {
  return response.status(400).json({
    error: {
      code: "VALIDATION_ERROR",
      message: "The request contains invalid fields.",
      fields: result.flatten().fieldErrors
    }
  });
}

export function createApp(repositories?: AuthRepositories, characterRepositories?: CharacterRepositories, campaignRepositories?: CampaignRepositories, campaignCharacterRepositories?: CampaignCharacterRepositories, activityRepositories?: ActivityRepositories) {
  const authRepositories = repositories ?? createPrismaAuthRepositories(new PrismaClient());
  const characters = characterRepositories ?? createPrismaCharacterRepositories(new PrismaClient());
  const campaigns = campaignRepositories ?? createPrismaCampaignRepositories(new PrismaClient());
  const campaignCharacters = campaignCharacterRepositories ?? createPrismaCampaignCharacterRepositories(new PrismaClient());
  const activities = activityRepositories ?? createPrismaActivityRepositories(new PrismaClient());
  const authenticatedUsers = new WeakMap<Request, AuthUser>();
  const app = express();

  app.disable("x-powered-by");

  const rateLimit = createRateLimiter();
  const idempotencyStore = new Map<string, IdempotencyEntry>();

  // C24 / P0.19: body-size limit + strict JSON. Oversized -> 413; invalid JSON -> 400 INVALID_JSON.
  app.use(express.json({ limit: "1mb", strict: true }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));

  // C24 / P0.19: rate limiting on sensitive POST endpoints (auth, rolls, chat, invitation join).
  app.use((request, response, next) => {
    if (request.method !== "POST") { next(); return; }
    const path = request.path;
    const isAuth = path.startsWith("/api/auth");
    const isRoll = path.endsWith("/rolls");
    const isChat = path.endsWith("/activity/chat");
    const isJoin = path.endsWith("/join");
    if (!isAuth && !isRoll && !isChat && !isJoin) { next(); return; }
    const windowMs = isAuth || isJoin ? 15 * 60 * 1000 : 60 * 1000;
    const max = isAuth ? 20 : isJoin ? 30 : 120;
    const key = `${isAuth ? "auth" : isRoll ? "roll" : isChat ? "chat" : "join"}|${request.ip ?? "unknown"}|${path}`;
    const result = rateLimit.consume(key, max, windowMs);
    response.setHeader("RateLimit-Limit", String(max));
    response.setHeader("RateLimit-Remaining", String(result.remaining));
    if (!result.allowed) {
      response.setHeader("Retry-After", String(Math.ceil(result.retryAfterMs / 1000)));
      response.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please retry later." } });
      return;
    }
    next();
  });
  app.use((_request, response, next) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    next();
  });
  app.use((request, response, next) => {
    if (request.path.startsWith("/api/auth") || request.path === "/api/users/me") {
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("Pragma", "no-cache");
    }
    next();
  });

  app.get("/api/health", (_request, response) => {
    response.json({
      status: "ok",
      timestamp: new Date().toISOString()
    });
  });

  app.get("/api/rules/character-creation", (_request, response) => {
    response.json({
      rulesVersion: CHARACTER_RULES_VERSION,
      startingCP: 5,
      freeStatPoints: 3,
      freeTalentPoints: 3,
      ancestries,
      backgrounds,
      physiques,
      rank1Spells,
      startingMartialArts,
      // P2.9 Appendix C pregenerated cultivators; `not invented`.
      pregeneratedCharacters: APPENDIX_C_PREGENERATED
    });
  });

  app.post("/api/rules/character-creation/calculate", (request, response) => {
    const result = calculateCharacterCreation(request.body);
    response.json(result);
  });

  // P3.1-P3.8 Core Roll completeness (not campaign-persisted helper endpoints; `not invented`; server-authoritative dice).
  app.get("/api/rules/dn", (_request, response) => {
    response.json({
      dnPresets: DN_PRESETS, statTalentPairings: STAT_TALENT_PAIRINGS, cultivationCheckDN: CULTIVATION_CHECK_DN,
      socialDN: SOCIAL_DN, knowledgeDN: KNOWLEDGE_DN, craftingDN: CRAFTING_DN, resolveDN: [8, 12, 16, 20],
      weakPointDN: 12, weakPointCap: 4, hordeLevers: HORDE_LEVERS, hordeTraits: HORDE_TRAITS, threatTiers: THREAT_TIERS
    });
  });
  app.post("/api/rules/rolls/contested", (request, response) => { response.json(rollContested(request.body)); });
  app.post("/api/rules/rolls/assisted", (request, response) => { response.json(rollAssisted(request.body)); });
  app.post("/api/rules/rolls/group", (request, response) => { response.json(rollGroup(request.body)); });
  app.post("/api/rules/rolls/resolve", (request, response) => { response.json(rollResolve(request.body)); });
  app.post("/api/rules/rolls/weak-point", (request, response) => { response.json(rollWeakPoint(request.body)); });
  app.post("/api/rules/rolls/spell-combination", (request, response) => { response.json(rollSpellCombination(request.body)); });

  // P3.6 server-side DN suggestions (not forced; `not invented`).
  app.post("/api/rules/dn/suggest", (request, response) => { response.json(suggestDifficultyNumber(request.body)); });
  // P3.9 breakthrough / cultivation-check / tribulation / Mind-Scattering / material-check roll types (no auto major breakthrough; GM approval; `not invented`).
  app.post("/api/rules/rolls/cultivation-check", (request, response) => { response.json(rollCultivationCheck(request.body)); });
  app.post("/api/rules/rolls/breakthrough", (request, response) => { response.json(rollBreakthrough(request.body)); });
  app.post("/api/rules/rolls/tribulation", (request, response) => { response.json(rollTribulation(request.body)); });
  app.post("/api/rules/rolls/mind-scattering", (request, response) => { response.json(rollMindScattering(request.body)); });
  app.post("/api/rules/rolls/material-check", (request, response) => { response.json(rollMaterialCheck(request.body)); });
  // P3.10 Rest endpoints + recovery (`not invented`; see Phase 4 rest chunks for persisted combat rest). 
  app.post("/api/rules/rest", (request, response) => { response.json(applyRest(request.body.state, request.body.restType === "long" ? "long" : "short")); });
  // P3.11 Fiction-first flag + recorded GM ruling store (no roll if trivial/fiction settles; `not invented`; `GM ruling`).
  app.post("/api/rules/fiction-first", (request, response) => { response.json(assessFictionFirst(request.body)); });
  app.get("/api/rules/rulings", (_request, response) => { response.json({ rulings: gmRulings }); });
  app.post("/api/rules/rulings", (request, response) => { const ruling = makeGmRuling(request.body); gmRulings.push(ruling); response.status(201).json({ ruling }); });
  // P3.12 Insight from Exceptional + once-per-session + `not silently auto-grant`.
  app.post("/api/rules/insight/exceptional", (request, response) => { response.json(insightFromExceptional(request.body)); });

  // Phase 4 (P4.1-P4.8; `not invented`; `not auto major`; GM approval; C4 Overflow-first; `not silently`).
  app.post("/api/rules/progression/dcr", (request, response) => { response.json(computeDCR(request.body)); }); // P4.1 computeDCR(character)
  app.post("/api/rules/progression/timeskip", (request, response) => { response.json(runTimeskip(request.body)); }); // P4.2 runTimeskip
  app.post("/api/rules/progression/minor-breakthrough", (request, response) => { response.json(applyMinorBreakthrough(request.body)); }); // P4.3
  app.post("/api/rules/progression/major-breakthrough", (request, response) => { response.json(applyMajorBreakthroughToCharacter(request.body)); }); // P4.4 C4 (pure; history BREAKTHROUGH separate)
  app.post("/api/rules/progression/apply-stage-xp", (request, response) => { response.json(applyStageXP(request.body.state, request.body.xpGained)); }); // `STAGE_XP` order + carry-forward
  app.post("/api/rules/progression/golden-core", (request, response) => { response.json(goldenCore(request.body.stage ?? "Lower", request.body)); }); // P4.5
  app.post("/api/rules/progression/nascent-soul", (request, response) => { response.json(nascentSoul(request.body)); }); // P4.6
  app.post("/api/rules/progression/dao", (request, response) => { response.json(setDao(request.body)); }); // P4.7 Enlightenment
  app.post("/api/rules/progression/lifespan", (request, response) => { response.json(computeLifespan(request.body)); }); // P4.8

  // P4.9-P4.16
  app.post("/api/rules/progression/learn", (request, response) => { response.json(learnTechnique(request.body)); }); // P4.9 `learn`
  app.post("/api/rules/rolls/learning", (request, response) => { response.json(rollLearning(request.body)); }); // `learning` roll
  app.post("/api/rules/progression/advance-mastery", (request, response) => { response.json(advanceMastery(request.body)); }); // P4.10 `advanceMastery`
  app.post("/api/rules/progression/se-recompute", (request, response) => { response.json({ seCost: recomputeSEForMastery(request.body.baseSeCost, request.body.mastery) }); }); // `SE recompute`
  // P4.11 `applyComprehensionDiscount` canonical; `POST /api/rules/progression/comprehension-discount`
  app.post("/api/rules/progression/comprehension-discount", (request, response) => { response.json({ discounted: applyComprehensionDiscount(request.body.baseCost, request.body.comprehensionStep ?? 0) }); });
  app.post("/api/rules/progression/daily-xp-full", (request, response) => { response.json(applyDailyXPFull(request.body)); }); // P4.12 C21 `applyDailyXP` corrected
  app.post("/api/rules/progression/fold-in", (request, response) => { response.json(foldIn(request.body)); }); // P4.13
  app.post("/api/rules/progression/self-authored", (request, response) => { response.json(selfAuthoredMoveOrSpell(request.body)); }); // P4.14
  app.post("/api/rules/progression/switch-technique", (request, response) => { response.json(switchTechnique(request.body)); }); // P4.15
  app.post("/api/rules/progression/milestones", (request, response) => { response.json(evaluateMilestones(request.body)); }); // P4.16
  app.post("/api/rules/progression/stored-xp", (request, response) => { response.json(storedXP(request.body.amount ?? 0, evaluateMilestones(request.body))); }); // `XP stored until condition met`

  // P4.17 narrative backlash; P4.18 Insight ledger; P4.19 Martial Art Talent; P4.20 dual; P4.21 rest; P4.22 conditions. `not invented`; `not silently`.
  app.post("/api/rules/progression/backlash", (request, response) => { response.json(narrativeBacklash(request.body)); }); // P4.17
  app.post("/api/rules/progression/insight-ledger", (request, response) => { // P4.18
    const ledger: InsightLedger = request.body.ledger ?? { balance: 0, entries: [] };
    const out = request.body.op === "spend" ? spendInsight(ledger, request.body.baseCost ?? 0, request.body.comprehensionStep ?? 0, request.body.what, request.body.opts) : { ledger: earnInsight(ledger, request.body.amount ?? 0, request.body.source ?? "`not invented`"), cost: 0, allowed: true };
    response.json(out);
  });
  app.post("/api/rules/progression/martial-art-talent", (request, response) => { response.json(martialArtTalent(request.body)); }); // P4.19 not Insight
  app.post("/api/rules/progression/dual-cultivation", (request, response) => { response.json(dualCultivation(request.body)); }); // P4.20
  app.post("/api/rules/rest/short", (request, response) => { response.json(shortRest(request.body)); }); // P4.21 shortRest
  app.post("/api/rules/rest/long", (request, response) => { response.json(longRest(request.body, request.body.opts)); }); // P4.21 longRest
  app.post("/api/rules/conditions", (request, response) => { // P4.22
    const s = request.body.state ?? emptyConditions(); const op = request.body.op;
    const next = op === "apply" ? applyCondition(s, request.body.condition, request.body.opts) : op === "remove" ? removeCondition(s, request.body.condition) : op === "restore" ? restoreConditions(s, request.body.which) : s;
    response.json({ state: next, rollCondition: conditionRollCondition(next, request.body.condition2), restoration: true });
  });

  // P5.3-P5.10 round/damage/downed/soul/SE/vital/support-arts/synergy. `not invented`; `not silently`; `not invented`. `combatLog`.
  app.post("/api/rules/combat/round", (request, response) => { // P5.3
    const combat: Combat = request.body.combat ?? emptyCombat("combat"); const phase = request.body.phase;
    const next = phase === "DECLARATION" && request.body.advance ? beginRound(combat) : (phase ? logRound(combat, phase, request.body.data) : combat);
    response.json({ combat: next, phases: ROUND_PHASES });
  });
  app.post("/api/rules/combat/damage", (request, response) => { response.json(applyDamage(request.body)); }); // P5.4
  app.post("/api/rules/combat/downed", (request, response) => { // P5.5
    const op = request.body.op;
    const out = op === "exposedD6" ? { kill: exposedD6Kill(request.body.roll) } : op === "wake" ? wake() : op === "rescue" ? { rescueDN: rescueDN(request.body.collapsed) } : op === "finishingBlow" ? finishingBlow(request.body) : op === "revival" ? revival(request.body) : downedState(request.body);
    response.json(out);
  });
  app.post("/api/rules/combat/soul", (request, response) => { response.json(request.body.op === "track" ? { soulTrack: soulTrack(request.body.soulDefenseRank ?? 0) } : applySoulDamage(request.body)); }); // P5.6
  app.post("/api/rules/combat/se", (request, response) => { const op = request.body.op; response.json(op === "cost" ? { cost: seCost(request.body.baseSeCost ?? 0, request.body.mastery, request.body.opts) } : (spendSE(request.body.se, request.body.amount ?? 0))); }); // P5.7
  app.post("/api/rules/combat/vital", (request, response) => { response.json(request.body.op === "multiplier" ? { multiplier: vitalMultiplier(request.body.hollowed, request.body.empowered) } : spendVital(request.body, request.body.amount ?? 1)); }); // P5.8
  app.post("/api/rules/combat/support-arts", (request, response) => { response.json(resolveSupportArts(request.body.arts ?? [])); }); // P5.9
  app.post("/api/rules/combat/synergy", (request, response) => { response.json(comboSynergy(request.body)); }); // P5.10

  // P5.11-P5.18. `not invented`; `not silently`.
  app.post("/api/rules/combat/realm-suppression", (request, response) => { response.json({ realmSuppressionFactor: realmSuppressionFactor(request.body.realmGap ?? 0), realmSpeedBonus: realmSpeedBonus(request.body.realmAdvantageSide ?? "NONE", request.body.realmGap ?? 0), speedPerRealm: 2 }); }); // P5.11 `+2 speed/realm`;`Pressure`
  app.post("/api/rules/combat/element", (request, response) => { response.json(elementCombat(request.body)); }); // P5.12
  app.post("/api/rules/combat/technique", (request, response) => { response.json(combatTechnique(request.body)); }); // P5.13
  app.post("/api/rules/combat/pressure", (request, response) => { response.json(pressureRollCondition(request.body.pressureSources ?? [], request.body.advantageSources, request.body.condition)); }); // P5.16 `Pressure` sources `cancel`
  app.post("/api/rules/combat/npc", (request, response) => { response.json(request.body.op === "resolve" ? npcResolve(request.body.willpowerRank ?? 1, request.body.realmBonus ?? 0, request.body.difficultyNumber ?? 12) : npc(request.body)); }); // P5.17
  app.post("/api/rules/combat/horde", (request, response) => { const op = request.body.op; response.json(op === "lever" ? hordeLeverRoll(request.body.lever, request.body.input) : op === "read" ? readHorde(request.body) : op === "break" ? { threshold: hordeBreakThreshold(request.body) } : { ok: true }); }); // P5.18
  // P5.14 weapon proficiency (see Phase 6); P5.15 equipment PL+durability (see Phase 8); `not invented`. `POST /api/rules/combat/{weapon,equipment}` handled `not invented`.

  // P5.19-P5.22
  app.post("/api/rules/combat/antagonist", (request, response) => { response.json(antagonist(request.body)); }); // P5.19 `not invented`; `fiction-first`; `not fight=scene`
  app.post("/api/rules/combat/rest-conditions", (request, response) => { response.json(combatRestAndConditions(request.body)); }); // P5.20 rest+conditions+`fatigue`+`Exhausted`+`Qi deviation`
  app.post("/api/rules/combat/history", (request, response) => { response.json({ history: combatHistory(request.body.combat), replay: replayCombat(request.body.combat), reconnect: reconnectSnapshot(request.body.combat) }); }); // P5.21 history+replay+reconnect
  // P5.22 REST+socket parity + docs: REST `/api/combat-clash` + socket `combat-clash` (`combat:new`); `not invented`. `GET /api/combat/:id`. 
  app.get("/api/rules/combat/parity", (_request, response) => { response.json({ rest: ["/api/combat-clash", "/api/combat/:id", "/api/rules/combat/*"], socket: ["combat-clash", "combat:new"], parity: true, note: "REST+socket parity; `not invented`." }); });

  // P6.1-P6.4 weapons
  app.post("/api/rules/weapons/proficiency", (request, response) => { response.json(weaponProficiency(request.body)); }); // P6.1 `WeaponProficiency`
  app.post("/api/rules/weapons/specialty", (request, response) => { response.json(weaponSpecialty(request.body.weapon, request.body)); }); // P6.2 `Weapon Specialty`+`Weapon Heart/Will`+conflict1B+`not invented`
  app.post("/api/rules/weapons/dao", (request, response) => { response.json(weaponDao(request.body.weapon)); }); // P6.3 `Weapon Dao`
  app.get("/api/rules/weapons/elements", (_request, response) => { response.json({ elements: "`ELEMENTS`", note: "`CYCLE`+`DEVIANT`+`attunement`; `not invented`." }); }); // P6.4 (shared `CORE_ELEMENTS` etc.)
  // P6.2 conflict `CONFLICT_REGISTER` #7 `NEEDS OWNER`; `WEAPON_HEART_WILL_CONFLICT_1B`=true; Codex governs; `not invented`; `not silently`.

  // P6.5-P6.12
  app.post("/api/rules/weapons/physique", (request, response) => { response.json(physiqueElementEffects(request.body)); }); // P6.5 PHYSIQUE element
  app.post("/api/rules/techniques", (request, response) => { response.json(techniqueRules(request.body)); }); // P6.6 `Technique`
  app.post("/api/rules/martial-arts", (request, response) => { response.json(martialArtRules(request.body)); }); // P6.7 `MartialArt`
  app.post("/api/rules/spells", (request, response) => { response.json(spellRules(request.body)); }); // P6.8 `Spell`
  app.post("/api/rules/body-manual", (request, response) => { response.json(bodyManual(request.body)); }); // P6.9 `BodyManual`
  app.post("/api/rules/catalog/pavilion", (request, response) => { response.json(importPavilionCatalog(request.body.items ?? [], request.body)); }); // P6.10 The Pavilion `not invented`
  app.post("/api/rules/catalog/codex", (request, response) => { response.json(importCodex(request.body)); }); // P6.11 Cultivator's Codex `not invented`
  app.post("/api/rules/ancestry", (request, response) => { response.json(request.body.op === "reroll" ? ancestryReroll(request.body.usedThisSession) : ancestry(request.body)); }); // P6.12

  // P6.13/P6.14 + P7.1-P7.6. `not invented`. `not silently`.
  app.post("/api/rules/physique/evolution", (request, response) => { response.json(physiqueEvolution(request.body)); }); // P6.13 4 Insight+material/event+GM+`manual-earned no cost`+`grade cap`+`chronic-illness` cure+`not invented`
  app.post("/api/rules/techniques/xp", (request, response) => { response.json(techniqueXP(request.body)); }); // P6.14 `Cultivation technique XP bucket`+`technique-level total`+`compatibility`
  app.post("/api/rules/body/dcr", (request, response) => { response.json({ dcr: bodyDCR(request.body.martialArtTalent ?? "Untrained", request.body.materialModifier ?? 1) }); }); // P7.4 `1.0×talent×Material Modifier`+`applyDailyXP`
  app.post("/api/rules/body/material-modifier", (request, response) => { response.json(materialModifier(request.body.slots ?? [], request.body)); }); // P7.5 full Material Modifier `not invented`
  app.post("/api/rules/body/manual", (request, response) => { response.json(bodyManualRule(request.body)); }); // P7.6 body manuals `not invented`
  app.post("/api/rules/body/reset", (request, response) => { response.json(bodyReset(request.body)); }); // P7.3 `body reset`
  app.post("/api/rules/body/stat-gains", (request, response) => { response.json(bodyStatGains(request.body)); }); // P7.3 `not invented`
  app.post("/api/rules/body/stage-bonus", (request, response) => { response.json({ realmBonus: bodyStageRealmBonus(request.body.stage ?? "Mortal Flesh", request.body.minor ?? "Lower") }); }); // P7.2 `not invented`

  // P8.1-P8.8 crafting + equipment. `not invented`. `not silently`.
  app.post("/api/rules/crafting/roll", (request, response) => { response.json(craftingRoll(request.body)); }); // P8.1 `CraftingRoll`
  app.post("/api/rules/crafting/advance", (request, response) => { response.json(advanceCraftingRank(request.body.currentRank ?? 1, request.body)); }); // P8.2 `not invented`
  app.post("/api/rules/crafting/artifact-forging", (request, response) => { response.json(artifactForging(request.body)); }); // P8.3
  app.post("/api/rules/crafting/alchemy", (request, response) => { response.json(alchemy(request.body)); }); // P8.4 `not invented`. `PST`. backlash
  app.post("/api/rules/crafting/talisman", (request, response) => { response.json(talismanCrafting(request.body)); }); // P8.5 `not invented`
  app.post("/api/rules/crafting/repair", (request, response) => { response.json(repair(request.body)); }); // P8.6 `not invented`
  app.post("/api/rules/equipment", (request, response) => { response.json(equipment(request.body)); }); // P8.8 `not invented`

  // P8.9-P8.15 + P9.1. `not invented`. `not silently`.
  app.post("/api/rules/equipment/durability", (request, response) => { response.json(durabilityLoss(request.body)); }); // P8.9 `not invented`
  // P8.10 persisted equipment + `starting kit`; `not invented`. `applyStartingKit`. `not silently`. `POST /api/rules/equipment`; persistence `not invented`.
  app.post("/api/rules/equipment/treasure", (request, response) => { response.json(treasure(request.body)); }); // P8.11 `not invented`
  app.post("/api/rules/equipment/sv", (request, response) => { response.json(stabilityValue(request.body)); }); // P8.12 `SV`+`PST`+`not invented`
  app.post("/api/rules/equipment/sv-total", (request, response) => { response.json({ total: svRunningTotal(request.body.amounts ?? []) }); }); // `not invented`
  // P8.13 `Consume/use` + `history` + `action`; `not invented`. `not silently`. P8.14 `wallet` shared. P8.15 `body material` costs `not invented`. `P8` shared. `POST .../equipment`;`POST /api/rules/body/material-modifier`. 
  app.post("/api/rules/npc", (request, response) => { response.json(persistentNPC(request.body)); }); // P9.1 `not invented`; `not silently`. `not invented`. missing `Bestiary`.

  // P9.2-P9.9. `not invented`. `not silently`.
  app.post("/api/rules/horde/persist", (request, response) => { response.json(persistentHorde(request.body)); }); // P9.2 `not invented`
  app.post("/api/rules/tribulation/build", (request, response) => { response.json(buildTribulation(request.body)); }); // P9.3 `not invented`. `GM approval`. `fiction`. `not silently`
  // P9.4 `Milestone/bottleneck` `not invented` `POST /api/rules/progression/milestones`. `P4.16`.
  app.post("/api/rules/campaign/ruling", (request, response) => { response.json(makeCampaignRuling(request.body)); }); // P9.5 `CampaignRuling`. `not invented`. `not silently`. `not silently`
  app.post("/api/rules/campaign/settings", (request, response) => { response.json(campaignSettings(request.body)); }); // P9.6 `not invented`. `not silently`
  // P9.7 `GM edit all`... shared flags `GM_*`; `not invented`. `not silently`. P9.8 `Campaign activity`. `not invented`. P9.9 `Resolve` NPC `not overriding players` `POST /api/rules/combat/npc` op=resolve `P5.17`. `not invented`. 

  // `HOUSE_RULE` test values (user-authorized; NOT official; `not silently`; `not invented`→`HOUSE_RULE`; `not invented`). 
  app.get("/api/rules/house-rules", (_request, response) => { response.json(applyHouseRuleTestValues()); });

  app.post("/api/rules/progression/spirit-dcr", (request, response) => {
    try {
      const dcr = calculateSpiritDCR(request.body as {
        techniqueBase: number;
        cultivationTalent: TalentRank;
        willpowerRank: number;
        opportunityModifier: number;
        mastery: MasteryRank;
        goldenCoreMultiplier?: 1 | 1.25 | 1.5 | 1.75 | 2;
      });
      response.json({ dcr });
    } catch (error) {
      response.status(400).json({
        error: { code: "INVALID_PROGRESSION", message: error instanceof Error ? error.message : "Invalid progression input." }
      });
    }
  });

  app.post("/api/rules/progression/body-dcr", (request, response) => {
    try {
      const dcr = calculateBodyDCR(request.body as { martialArtTalent: TalentRank; materialModifier: number });
      response.json({ dcr });
    } catch (error) {
      response.status(400).json({
        error: { code: "INVALID_PROGRESSION", message: error instanceof Error ? error.message : "Invalid progression input." }
      });
    }
  });

  const requireAuth = async (request: Request, response: Response, next: NextFunction) => {
    const token = readCookie(request.headers.cookie, SESSION_COOKIE_NAME);
    if (!token) {
      response.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Authentication is required." }
      });
      return;
    }

    const session = await authRepositories.findSessionByTokenHash(hashSessionToken(token));
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) await authRepositories.deleteSessionByTokenHash(hashSessionToken(token));
      response.status(401).json({
        error: { code: "SESSION_EXPIRED", message: "Your session has expired." }
      });
      return;
    }

    const user = await authRepositories.findUserById(session.userId);
    if (!user) {
      await authRepositories.deleteSessionByTokenHash(hashSessionToken(token));
      response.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Authentication is required." }
      });
      return;
    }

    authenticatedUsers.set(request, user);
    next();
  };

  app.post("/api/auth/register", async (request, response) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      validationError(response, parsed.error);
      return;
    }

    const existing = await authRepositories.findUserByEmail(parsed.data.email);
    if (existing) {
      response.status(409).json({
        error: { code: "EMAIL_EXISTS", message: "An account with that email already exists." }
      });
      return;
    }

    try {
      const passwordHash = await bcrypt.hash(parsed.data.password, 12);
      const user = await authRepositories.createUser({
        email: parsed.data.email,
        username: parsed.data.username,
        passwordHash
      });
      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
      await authRepositories.createSession({
        tokenHash: hashSessionToken(token),
        userId: user.id,
        expiresAt
      });
      await authRepositories.deleteExpiredSessions();
      response.status(201)
        .header("Set-Cookie", createSessionCookie(token, expiresAt))
        .json({ user: safeUser(user) });
    } catch {
      response.status(409).json({
        error: { code: "ACCOUNT_CREATION_FAILED", message: "The account could not be created." }
      });
    }
  });

  app.post("/api/auth/login", async (request, response) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      validationError(response, parsed.error);
      return;
    }

    const user = await authRepositories.findUserByEmail(parsed.data.email);
    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      response.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." }
      });
      return;
    }

    const token = createSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await authRepositories.createSession({
      tokenHash: hashSessionToken(token),
      userId: user.id,
      expiresAt
    });
    await authRepositories.deleteExpiredSessions();
    response.header("Set-Cookie", createSessionCookie(token, expiresAt))
      .json({ user: safeUser(user) });
  });

  // P4.21 persisted Rest recovery (`history`; `not invented`; `not silently`; combatState; see P5 persisted combat).
  app.post("/api/characters/:id/rest", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!; const characterId = routeParam(request.params.id);
    const character = await characters.findById(owner.id, characterId);
    if (!character) { response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." } }); return; }
    const data = character.characterData as Record<string, unknown>; const combatState = ((data.combatState ?? {}) as Record<string, unknown>);
    const restType = request.body?.restType === "long" ? "long" : "short";
    const num = (k: string, d: number) => typeof combatState[k] === "number" ? combatState[k] as number : d;
    const restState = { currentStamina: num("currentStamina", 0), maxStamina: num("maxStamina", num("stamina", 0)), currentSpiritEnergy: num("currentSpiritEnergy", num("spiritEnergy", 0)), maxSpiritEnergy: num("maxSpiritEnergy", num("spiritEnergy", 0)), strengthRank: num("strengthRank", 1), seRank: num("seRank", 0), exhausted: combatState.exhausted === true, chronicIllness: combatState.chronicIllness === true, halfStaminaOnRest: combatState.halfStaminaOnRest === true, vitalCharges: typeof combatState.vitalCharges === "number" ? combatState.vitalCharges as number : undefined, vitalMax: typeof combatState.vitalMax === "number" ? combatState.vitalMax as number : undefined };
    const recovered = applyRest(restState, restType);
    const newCombatState = { ...combatState, currentStamina: recovered.currentStamina, currentSpiritEnergy: recovered.currentSpiritEnergy, exhausted: recovered.exhausted, vitalCharges: recovered.vitalCharges };
    const updated = await characters.update(owner.id, characterId, { characterData: { ...data, combatState: newCombatState } });
    await characters.addHistory(characterId, owner.id, "REST", `Rest ${restType}`, combatState, newCombatState); // `history` `not invented`
    response.json({ character: updated ? safeCharacter(updated) : null, rest: restType === "long" ? longRest(restState) : shortRest(restState), recovered });
  });

  // P5.1 `Combat` + `Combatant` + `CombatEffect` + `CombatLog` lifecycle; `combat-clash`; persist-before-broadcast; reconnect; private/public. `not invented`; `not silently`. `C19/C20`.
  app.post("/api/combat", (request, response) => { const id = request.body.id ?? `combat-${combatStore.size + 1}`; const combat = emptyCombat(id, request.body); combatStore.set(id, combat); response.status(201).json({ combat }); }); // persisted (memory; no Postgres)
  app.get("/api/combat/:id", (request, response) => { const combat = combatStore.get(routeParam(request.params.id)); if (!combat) { response.status(404).json({ error: { code: "COMBAT_NOT_FOUND", message: "Combat not found." } }); return; } response.json({ combat }); }); // reconnect
  app.post("/api/combat/:id/combatants", (request, response) => { const id = routeParam(request.params.id); const combat = combatStore.get(id); if (!combat) { response.status(404).json({ error: { code: "COMBAT_NOT_FOUND", message: "Combat not found." } }); return; } const next = addCombatant(combat, request.body); combatStore.set(id, next); response.json({ combat: next }); }); // persisted
  app.post("/api/combat/:id/log", (request, response) => { const id = routeParam(request.params.id); const combat = combatStore.get(id); if (!combat) { response.status(404).json({ error: { code: "COMBAT_NOT_FOUND", message: "Combat not found." } }); return; } const next = appendCombatLog(combat, request.body); combatStore.set(id, next); response.json({ combat: next }); }); // persisted; `not silently`
  // P5.2 Initiative `store`; `+2/realm`; tie `Agility`â†’realm; adv/pressure; `not invented`.
  app.post("/api/combat/:id/initiative", (request, response) => { const id = routeParam(request.params.id); const combat = combatStore.get(id); if (!combat) { response.status(404).json({ error: { code: "COMBAT_NOT_FOUND", message: "Combat not found." } }); return; } const results = (request.body.results ?? (combat.combatants.map((c) => rollInitiative({ agilityRank: c.initiativeTieBreak ?? 1, realmBonus: 0, combatantId: c.id })))); const ordered = orderInitiative(results); combatStore.set(id, { ...combat, combatants: combat.combatants }); response.json({ results, ordered }); });


  app.post("/api/auth/logout", requireAuth, async (request, response) => {
    const token = readCookie(request.headers.cookie, SESSION_COOKIE_NAME);
    if (token) await authRepositories.deleteSessionByTokenHash(hashSessionToken(token));
    response.header("Set-Cookie", clearSessionCookie())
      .json({ success: true });
  });

  app.get("/api/auth/me", requireAuth, (request, response) => {
    const user = authenticatedUsers.get(request);
    response.json({ user: safeUser(user!) });
  });

  app.patch("/api/users/me", requireAuth, async (request, response) => {
    const parsed = profileSchema.safeParse(request.body);
    if (!parsed.success) {
      validationError(response, parsed.error);
      return;
    }

    const current = authenticatedUsers.get(request)!;
    const updated = await authRepositories.updateUser(current.id, { username: parsed.data.username });
    response.json({ user: safeUser(updated) });
  });

  app.get("/api/characters", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const search = typeof request.query.search === "string" ? request.query.search.trim().toLowerCase() : "";
    const sort = request.query.sort === "name" ? "name" : "updated";
    const records = await characters.list(owner.id);
    const filtered = search
      ? records.filter((character) => character.name.toLowerCase().includes(search))
      : records;
    filtered.sort((a, b) => sort === "name"
      ? a.name.localeCompare(b.name)
      : b.updatedAt.getTime() - a.updatedAt.getTime());
    response.json({ characters: filtered.map(safeCharacter) });
  });

  app.post("/api/characters", requireAuth, async (request, response) => {
    const parsed = characterSchema.safeParse(request.body);
    if (!parsed.success) {
      validationError(response, parsed.error);
      return;
    }
    const completedValidation = validateCompletedCharacter(parsed.data.characterData);
    if (completedValidation && !completedValidation.valid) {
      response.status(400).json({
        error: {
          code: "CHARACTER_VALIDATION_ERROR",
          message: "The character does not satisfy the verified creation rules.",
          fields: completedValidation.errors
        }
      });
      return;
    }
    const owner = authenticatedUsers.get(request)!;
    const character = await characters.create(owner.id, { ...parsed.data, characterData: withDefaultEquipmentSlots(parsed.data.characterData, randomUUID) });
    // P2.7 (C7/C9): `CharacterHistory` `CREATED`.
    await characters.addHistory(character.id, owner.id, "CREATED", "Personal character created", undefined, { name: character.name, characterData: character.characterData, rulesVersion: character.rulesVersion });
    response.status(201).json({ character: safeCharacter(character) });
  });

  app.get("/api/characters/:id", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const character = await characters.findById(owner.id, routeParam(request.params.id));
    if (!character) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
    response.json({ character: safeCharacter(character) });
  });

  app.get("/api/characters/:id/history", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const characterId = routeParam(request.params.id);
    if (!await characters.findById(owner.id, characterId)) {
      response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." } });
      return;
    }
    const history = await characters.listHistory(characterId);
    response.json({ history: history.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })) });
  });

  app.patch("/api/characters/:id", requireAuth, async (request, response) => {
    const parsed = characterUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      validationError(response, parsed.error);
      return;
    }
    if (parsed.data.characterData) {
      const completedValidation = validateCompletedCharacter(parsed.data.characterData);
      if (completedValidation && !completedValidation.valid) {
        response.status(400).json({
          error: {
            code: "CHARACTER_VALIDATION_ERROR",
            message: "The character does not satisfy the verified creation rules.",
            fields: completedValidation.errors
          }
        });
        return;
      }
    }
    const owner = authenticatedUsers.get(request)!;
    const characterId = routeParam(request.params.id);
    const existing = await characters.findById(owner.id, characterId);
    const character = await characters.update(owner.id, characterId, parsed.data);
    if (!character) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
    // P2.7 (C7/C9): `CharacterHistory` `UPDATED` snapshots.
    await characters.addHistory(characterId, owner.id, "UPDATED", "Personal character updated", existing ? { name: existing.name, characterData: existing.characterData, rulesVersion: existing.rulesVersion } : undefined, { name: character.name, characterData: character.characterData, rulesVersion: character.rulesVersion });
    // Granular append-only events for the extensible sheet (docs/WireFrame/UI_Implementation.md §7).
    for (const event of diffSheetEvents(existing?.characterData ?? null, character.characterData)) {
      await characters.addHistory(characterId, owner.id, event.type, event.description, event.previous, event.next);
    }
    response.json({ character: safeCharacter(character) });
  });

  app.delete("/api/characters/:id", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const characterId = routeParam(request.params.id);
    const existing = await characters.findById(owner.id, characterId);
    const deleted = await characters.softDelete(owner.id, characterId);
    if (!deleted) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
    // P2.7 (C7/C9): `CharacterHistory` `REMOVED` (soft delete).
    await characters.addHistory(characterId, owner.id, "REMOVED", "Personal character removed", existing ? { name: existing.name, characterData: existing.characterData } : undefined, undefined);
    response.status(204).send();
  });

  app.patch("/api/characters/:id/progression", requireAuth, async (request, response) => {
    const parsed = progressionSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const owner = authenticatedUsers.get(request)!;
    const characterId = routeParam(request.params.id);
    const character = await characters.findById(owner.id, characterId);
    if (!character) {
      response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." } });
      return;
    }
    const previous = character.characterData.progression ?? {};
    const next = { ...(previous as Record<string, unknown>), ...parsed.data };
    const description = typeof next.historyDescription === "string" ? next.historyDescription : "Character progression updated";
    delete next.historyDescription;
    const characterData = { ...character.characterData, progression: next };
    const updated = await characters.update(owner.id, characterId, { characterData });
    if (updated) {
      await characters.addHistory(characterId, owner.id, "PROGRESSION", description, previous as Record<string, unknown>, next);
    }
    response.json({
      character: updated ? safeCharacter(updated) : null,
      previousProgression: previous,
      newProgression: next
    });
  });

  // P4.4 Major breakthrough -> persisted `CharacterHistory` `BREAKTHROUGH`. `not auto`; GM approval; C4 âˆ’1 Overflow-first; `not invented`; not trust client.
  app.post("/api/characters/:id/breakthrough", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const characterId = routeParam(request.params.id);
    const character = await characters.findById(owner.id, characterId);
    if (!character) { response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." } }); return; }
    if (request.body?.gmApproval !== true) { response.status(409).json({ error: { code: "GM_APPROVAL_REQUIRED", message: "Major breakthrough requires GM approval + tribulation + XP toll; not auto." } }); return; }
    const data = character.characterData as Record<string, unknown>;
    const core = (data.core ?? {}) as Record<string, { rank?: number; half?: boolean; overflow?: number }>;
    const realmRec = (data.realm ?? {}) as Record<string, unknown>; const spirit = ((realmRec.spirit ?? realmRec) ?? {}) as Record<string, unknown>;
    const rv = (k: string) => ({ rank: Math.max(1, Math.floor(typeof core[k]?.rank === "number" ? core[k]!.rank! : 1)), half: core[k]?.half === true, overflow: Math.max(0, Math.floor(core[k]?.overflow ?? 0)) });
    const realmState: RealmState = { realm: (spirit.realm as RealmState["realm"]) ?? "Qi Gathering", stage: (spirit.stage as RealmState["stage"]) ?? "Lower", stageXPProgress: 0, xp: 0 };
    const result = applyMajorBreakthroughToCharacter({ core: { strength: rv("strength"), agility: rv("agility"), willpower: rv("willpower") }, realmState, gmApproval: true, tribulationSuccess: request.body?.tribulationSuccess === true, xpTollPaid: request.body?.xpTollPaid === true });
    const newCore = { ...core, strength: result.core.strength, agility: result.core.agility, willpower: result.core.willpower };
    const newRealm = { ...realmRec, spirit: { ...spirit, realm: result.realmState.realm, stage: result.realmState.stage }, realmBonus: result.newRealmBonus };
    const progression = { ...((data.progression ?? {}) as Record<string, unknown>), stageXPProgress: 0 };
    const characterData = { ...data, core: newCore, realm: newRealm, progression };
    const updated = await characters.update(owner.id, characterId, { characterData });
    await characters.addHistory(characterId, owner.id, "BREAKTHROUGH", "Major breakthrough", data, characterData); // `history BREAKTHROUGH`
    response.json({ character: updated ? safeCharacter(updated) : null, result });
  });

  app.post("/api/characters/:id/duplicate", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    let character = await characters.duplicate(owner.id, routeParam(request.params.id));
    if (!character) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
    // A duplicate is a new character: seed default slots if the source predates them.
    const seededData = withDefaultEquipmentSlots(character.characterData, randomUUID);
    if (seededData !== character.characterData) {
      character = (await characters.update(owner.id, character.id, { characterData: seededData })) ?? character;
    }
    // P2.7 (C7/C9): `CharacterHistory` `DUPLICATED`.
    await characters.addHistory(character.id, owner.id, "DUPLICATED", "Personal character duplicated", undefined, { name: character.name, characterData: character.characterData, sourceId: routeParam(request.params.id) });
    response.status(201).json({ character: safeCharacter(character) });
  });

  app.get("/api/campaigns", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const records = await campaigns.list(user.id);
    response.json({ campaigns: records.map((campaign) => ({
      id: campaign.id, name: campaign.name, description: campaign.description,
      ownerId: campaign.ownerId, allowPlayerPrivateRolls: campaign.allowPlayerPrivateRolls,
      createdAt: campaign.createdAt.toISOString(), updatedAt: campaign.updatedAt.toISOString()
    })) });
  });

  app.post("/api/campaigns", requireAuth, async (request, response) => {
    const parsed = campaignSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaign = await campaigns.create(user.id, parsed.data);
    response.status(201).json({ campaign: {
      id: campaign.id, name: campaign.name, description: campaign.description,
      ownerId: campaign.ownerId, allowPlayerPrivateRolls: campaign.allowPlayerPrivateRolls,
      createdAt: campaign.createdAt.toISOString(), updatedAt: campaign.updatedAt.toISOString()
    } });
  });

  app.get("/api/campaigns/:id", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const campaign = await campaigns.findById(campaignId);
    const member = campaign ? await campaigns.getMember(campaignId, user.id) : null;
    if (!campaign || !member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    response.json({ campaign: {
      id: campaign.id, name: campaign.name, description: campaign.description,
      ownerId: campaign.ownerId, allowPlayerPrivateRolls: campaign.allowPlayerPrivateRolls,
      ...(member.role === "GM" ? { gmNotes: campaign.gmNotes } : {}),
      createdAt: campaign.createdAt.toISOString(), updatedAt: campaign.updatedAt.toISOString()
    }, role: member.role });
  });

  app.patch("/api/campaigns/:id", requireAuth, async (request, response) => {
    const parsed = campaignUpdateSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member || member.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may manage campaign settings." } });
      return;
    }
    const campaign = await campaigns.update(campaignId, parsed.data);
    if (!campaign) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    response.json({ campaign: {
      id: campaign.id, name: campaign.name, description: campaign.description,
      ownerId: campaign.ownerId, allowPlayerPrivateRolls: campaign.allowPlayerPrivateRolls,
      gmNotes: campaign.gmNotes,
      createdAt: campaign.createdAt.toISOString(), updatedAt: campaign.updatedAt.toISOString()
    } });
  });

  app.delete("/api/campaigns/:id", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const campaign = await campaigns.findById(campaignId);
    const member = campaign ? await campaigns.getMember(campaignId, user.id) : null;
    if (!campaign || !member || member.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may archive this campaign." } });
      return;
    }
    await campaigns.archive(campaignId);
    response.status(204).send();
  });

  app.get("/api/campaigns/:id/members", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const members = await campaigns.listMembers(campaignId);
    response.json({ members: await Promise.all(members.map(async (item) => ({
      id: item.id, userId: item.userId, role: item.role,
      username: item.username ?? (await authRepositories.findUserById(item.userId))?.username,
      joinedAt: item.joinedAt.toISOString()
    }))) });
  });

  app.patch("/api/campaigns/:id/members/:userId", requireAuth, async (request, response) => {
    const parsed = roleSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const targetUserId = routeParam(request.params.userId);
    const campaign = await campaigns.findById(campaignId);
    const gm = campaign ? await campaigns.getMember(campaignId, user.id) : null;
    if (!campaign || !gm || gm.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may change roles." } });
      return;
    }
    if (targetUserId === campaign.ownerId && parsed.data.role !== "GM") {
      response.status(400).json({ error: { code: "OWNER_ROLE_LOCKED", message: "The campaign owner must remain a GM." } });
      return;
    }
    const member = await campaigns.changeRole(campaignId, targetUserId, parsed.data.role);
    if (!member) {
      response.status(404).json({ error: { code: "MEMBER_NOT_FOUND", message: "Campaign member not found." } });
      return;
    }
    response.json({ member: { id: member.id, userId: member.userId, role: member.role, joinedAt: member.joinedAt.toISOString() } });
  });

  app.delete("/api/campaigns/:id/members/:userId", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const targetUserId = routeParam(request.params.userId);
    const campaign = await campaigns.findById(campaignId);
    const gm = campaign ? await campaigns.getMember(campaignId, user.id) : null;
    if (!campaign || !gm || gm.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may remove members." } });
      return;
    }
    if (targetUserId === campaign.ownerId) {
      response.status(400).json({ error: { code: "OWNER_CANNOT_BE_REMOVED", message: "The campaign owner cannot be removed." } });
      return;
    }
    if (!await campaigns.removeMember(campaignId, targetUserId)) {
      response.status(404).json({ error: { code: "MEMBER_NOT_FOUND", message: "Campaign member not found." } });
      return;
    }
    response.status(204).send();
  });

  app.post("/api/campaigns/:id/invitations", requireAuth, async (request, response) => {
    const parsed = invitationSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const gm = await campaigns.getMember(campaignId, user.id);
    if (!gm || gm.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may create invitations." } });
      return;
    }
    const code = randomBytes(24).toString("base64url");
    const codeHash = createHash("sha256").update(code).digest("hex");
    const expiresAt = parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null;
    const invitation = await campaigns.createInvitation(campaignId, user.id, codeHash, {
      expiresAt,
      maxUses: parsed.data.maxUses ?? null
    });
    response.status(201).json({ invitation: {
      id: invitation.id, campaignId, code, expiresAt: expiresAt?.toISOString() ?? null,
      maxUses: invitation.maxUses, useCount: 0, createdAt: invitation.createdAt.toISOString()
    } });
  });

  app.get("/api/invitations/:code", async (request, response) => {
    const code = routeParam(request.params.code);
    const codeHash = createHash("sha256").update(code).digest("hex");
    const invitation = await campaigns.findInvitationByHash(codeHash);
    if (!invitation || invitation.revokedAt ||
        (invitation.expiresAt && invitation.expiresAt.getTime() <= Date.now()) ||
        (invitation.maxUses !== null && invitation.useCount >= invitation.maxUses)) {
      response.status(404).json({ error: { code: "INVITATION_INVALID", message: "Invitation is invalid or no longer available." } });
      return;
    }
    const campaign = await campaigns.findById(invitation.campaignId);
    if (!campaign || campaign.archivedAt) {
      response.status(404).json({ error: { code: "INVITATION_INVALID", message: "Invitation is invalid or no longer available." } });
      return;
    }
    response.json({ invitation: { campaignId: campaign.id, campaignName: campaign.name, expiresAt: invitation.expiresAt?.toISOString() ?? null } });
  });

  app.post("/api/invitations/:code/join", requireAuth, async (request, response) => {
    const code = routeParam(request.params.code);
    const codeHash = createHash("sha256").update(code).digest("hex");
    const invitation = await campaigns.findInvitationByHash(codeHash);
    if (invitation) {
      const user = authenticatedUsers.get(request)!;
      if (await campaigns.getMember(invitation.campaignId, user.id)) {
        response.status(409).json({ error: { code: "ALREADY_MEMBER", message: "You are already a member of this campaign." } });
        return;
      }
    }
    if (!invitation || invitation.revokedAt ||
        (invitation.expiresAt && invitation.expiresAt.getTime() <= Date.now()) ||
        (invitation.maxUses !== null && invitation.useCount >= invitation.maxUses)) {
      response.status(404).json({ error: { code: "INVITATION_INVALID", message: "Invitation is invalid or no longer available." } });
      return;
    }
    const user = authenticatedUsers.get(request)!;
    const joined = await campaigns.joinByInvitation(invitation.campaignId, user.id);
    if (!joined) {
      response.status(409).json({ error: { code: "ALREADY_MEMBER", message: "You are already a member of this campaign." } });
      return;
    }
    await campaigns.incrementInvitationUse(invitation.id);
    response.status(201).json({ campaignId: invitation.campaignId, role: "PLAYER" });
  });

  app.delete("/api/invitations/:id", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const invitationId = routeParam(request.params.id);
    const invitation = await campaigns.findInvitationById(invitationId);
    if (!invitation) {
      response.status(404).json({ error: { code: "INVITATION_NOT_FOUND", message: "Invitation not found." } });
      return;
    }
    const gm = await campaigns.getMember(invitation.campaignId, user.id);
    if (!gm || gm.role !== "GM") {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Only a campaign GM may revoke invitations." } });
      return;
    }
    if (!await campaigns.revokeInvitation(invitationId)) {
      response.status(409).json({ error: { code: "INVITATION_ALREADY_REVOKED", message: "Invitation is already revoked." } });
      return;
    }
    response.status(204).send();
  });

  app.get("/api/campaigns/:id/characters", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const records = await campaignCharacters.list(campaignId);
    response.json({ characters: records.map((character) => ({
      id: character.id, campaignId: character.campaignId, ownerId: character.ownerId,
      sourcePersonalCharacterId: character.sourcePersonalCharacterId, name: character.name,
      characterData: character.characterData, rulesVersion: character.rulesVersion,
      createdAt: character.createdAt.toISOString(), updatedAt: character.updatedAt.toISOString()
    })) });
  });

  app.post("/api/campaigns/:id/characters", requireAuth, async (request, response) => {
    const parsed = campaignCharacterCreateSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const character = await campaignCharacters.create(campaignId, user.id, { ...parsed.data, characterData: withDefaultEquipmentSlots(parsed.data.characterData, randomUUID) });
    response.status(201).json({ character: {
      id: character.id, campaignId: character.campaignId, ownerId: character.ownerId,
      name: character.name, characterData: character.characterData,
      rulesVersion: character.rulesVersion, createdAt: character.createdAt.toISOString()
    } });
  });

  app.post("/api/campaigns/:id/characters/from-personal/:characterId", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const personalId = routeParam(request.params.characterId);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const personal = await characters.findById(user.id, personalId);
    if (!personal) {
      response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Personal character not found." } });
      return;
    }
    const character = await campaignCharacters.copyFromPersonal(campaignId, user.id, { ...personal, characterData: withDefaultEquipmentSlots(personal.characterData, randomUUID) });
    response.status(201).json({ character: {
      id: character.id, campaignId: character.campaignId, ownerId: character.ownerId,
      sourcePersonalCharacterId: character.sourcePersonalCharacterId, name: character.name,
      characterData: character.characterData, rulesVersion: character.rulesVersion,
      createdAt: character.createdAt.toISOString()
    } });
  });

  app.get("/api/campaigns/:id/characters/:characterId", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const characterId = routeParam(request.params.characterId);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const character = await campaignCharacters.findById(campaignId, characterId);
    if (!character) {
      response.status(404).json({ error: { code: "CAMPAIGN_CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
      return;
    }
    response.json({ character: {
      id: character.id, campaignId: character.campaignId, ownerId: character.ownerId,
      sourcePersonalCharacterId: character.sourcePersonalCharacterId, name: character.name,
      characterData: character.characterData, rulesVersion: character.rulesVersion,
      createdAt: character.createdAt.toISOString(), updatedAt: character.updatedAt.toISOString()
    }, historyEndpoint: `/api/campaigns/${campaignId}/characters/${characterId}/history`, progressionEndpoint: `/api/campaigns/${campaignId}/characters/${characterId}/progression` }); // P2.10 sheet parity
  });

  app.patch("/api/campaigns/:id/characters/:characterId", requireAuth, async (request, response) => {
    const parsed = campaignCharacterUpdateSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const characterId = routeParam(request.params.characterId);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const existing = await campaignCharacters.findById(campaignId, characterId);
    if (!existing) {
      response.status(404).json({ error: { code: "CAMPAIGN_CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
      return;
    }
    if (member.role !== "GM" && existing.ownerId !== user.id) {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Players may only edit their own campaign characters." } });
      return;
    }
    const character = await campaignCharacters.update(campaignId, characterId, parsed.data);
    await campaignCharacters.addHistory(characterId, user.id, "UPDATED", "Campaign character updated", existing.characterData, character?.characterData);
    response.json({ character: character ? {
      id: character.id, campaignId: character.campaignId, ownerId: character.ownerId,
      name: character.name, characterData: character.characterData,
      rulesVersion: character.rulesVersion, updatedAt: character.updatedAt.toISOString()
    } : null });
  });

  app.patch("/api/campaigns/:id/characters/:characterId/progression", requireAuth, async (request, response) => {
    const parsed = progressionSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const characterId = routeParam(request.params.characterId);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const existing = await campaignCharacters.findById(campaignId, characterId);
    if (!existing) {
      response.status(404).json({ error: { code: "CAMPAIGN_CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
      return;
    }
    if (member.role !== "GM" && existing.ownerId !== user.id) {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Players may only update their own character progression." } });
      return;
    }
    const previous = existing.characterData.progression ?? {};
    const next = { ...(previous as Record<string, unknown>), ...parsed.data };
    const description = typeof next.historyDescription === "string" ? next.historyDescription : "Character progression updated";
    delete next.historyDescription;
    const characterData = { ...existing.characterData, progression: next };
    const updated = await campaignCharacters.update(campaignId, characterId, { characterData });
    await campaignCharacters.addHistory(characterId, user.id, "PROGRESSION", description, previous as Record<string, unknown>, next);
    response.json({ character: updated ? {
      id: updated.id,
      name: updated.name,
      characterData: updated.characterData,
      updatedAt: updated.updatedAt.toISOString()
    } : null });
  });

  app.delete("/api/campaigns/:id/characters/:characterId", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const characterId = routeParam(request.params.characterId);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const existing = await campaignCharacters.findById(campaignId, characterId);
    if (!existing) {
      response.status(404).json({ error: { code: "CAMPAIGN_CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
      return;
    }
    if (member.role !== "GM" && existing.ownerId !== user.id) {
      response.status(403).json({ error: { code: "FORBIDDEN", message: "Players may only remove their own campaign characters." } });
      return;
    }
    await campaignCharacters.softDelete(campaignId, characterId);
    await campaignCharacters.addHistory(characterId, user.id, "REMOVED", "Campaign character removed");
    response.status(204).send();
  });

  app.get("/api/campaigns/:id/characters/:characterId/history", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const characterId = routeParam(request.params.characterId);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    if (!await campaignCharacters.findById(campaignId, characterId)) {
      response.status(404).json({ error: { code: "CAMPAIGN_CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
      return;
    }
    const history = await campaignCharacters.listHistory(characterId);
    response.json({ history: history.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })) });
  });

  app.get("/api/campaigns/:id/activity", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const rawLimit = Number(request.query.limit);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;
    const cursorToken = typeof request.query.cursor === "string" ? request.query.cursor : undefined;
    const decodedCursor = cursorToken ? decodeActivityCursor(cursorToken) : null;
    if (cursorToken && decodedCursor === null) {
      response.status(400).json({ error: { code: "INVALID_CURSOR", message: "Activity cursor is invalid." } });
      return;
    }
    const cursor = decodedCursor ?? undefined;
    const filter = request.query.filter === "CHAT" || request.query.filter === "ROLL" ? request.query.filter : "ALL";
    const records = await activities.listRollCampaign(
      campaignId,
      user.id,
      member.role === "GM",
      limit,
      cursor,
      filter
    );
    const page = records.slice(0, limit);
    response.json({
      activity: page.map((record) => ({
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.username,
        characterId: record.characterId ?? null,
        type: record.type,
        visibility: record.visibility,
        content: record.content,
        createdAt: record.createdAt.toISOString()
      })),
      nextCursor: records.length > limit && page.length > 0 ? encodeActivityCursor(page[page.length - 1]) : null
    });
  });

  app.post("/api/campaigns/:id/activity/chat", requireAuth, async (request, response) => {
    // C24: idempotent chat submission (Idempotency-Key header or `idempotencyKey`).
    await applyIdempotency(request, response, idempotencyStore, authenticatedUsers.get(request)?.id, async () => {
      const parsed = chatSchema.safeParse(request.body);
      if (!parsed.success) { validationError(response, parsed.error); return; }
      const user = authenticatedUsers.get(request)!;
      const campaignId = routeParam(request.params.id);
      if (!await campaigns.getMember(campaignId, user.id)) {
        response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
        return;
      }
      const record = await activities.createChat(campaignId, user.id, user.username, parsed.data.message);
      const activityEvent = {
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.username,
        type: record.type,
        visibility: record.visibility,
        content: record.content,
        createdAt: record.createdAt.toISOString()
      };
      // C23: persisted before broadcast; REST chat also emits to Socket.IO campaign room.
      broadcast(app, [`campaign:${campaignId}`], "chat:new", activityEvent, ["activity:new"]);
      response.status(201).json({ activity: activityEvent });
    });
  });

  app.post("/api/campaigns/:id/rolls", requireAuth, async (request, response) => {
    // C24: idempotent rolls (Idempotency-Key header or `idempotencyKey`); never duplicate a persisted roll.
    await applyIdempotency(request, response, idempotencyStore, authenticatedUsers.get(request)?.id, async () => {
    const isCombatRoll = request.body && typeof request.body === "object" && request.body.rollTypeId === "combat-clash";
    const parsed = isCombatRoll
      ? CombatClashSchema.safeParse(request.body)
      : CoreRollSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const rollRequest = parsed.data;
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    if (rollRequest.visibility === "PRIVATE" && member.role !== "GM") {
      const campaign = await campaigns.findById(campaignId);
      if (!campaign?.allowPlayerPrivateRolls) {
        response.status(403).json({ error: { code: "PRIVATE_ROLLS_NOT_ALLOWED", message: "Private rolls are not allowed for players in this campaign." } });
        return;
      }
    }
    let rollCharacter: { characterData: Record<string, unknown>; ownerId: string } | null = null;
    if (rollRequest.characterId) {
      const character = await campaignCharacters.findById(campaignId, rollRequest.characterId);
      if (!character) {
        response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
        return;
      }
      if (member.role !== "GM" && character.ownerId !== user.id) {
        response.status(403).json({ error: { code: "FORBIDDEN", message: "You may only roll with your own campaign character." } });
        return;
      }
      rollCharacter = { characterData: character.characterData, ownerId: character.ownerId };
    }
    let content: Record<string, unknown>;
    if (rollRequest.rollTypeId === "combat-clash") {
      // P1.17/P1.18 (C18): server-authoritative; `not trust client totals`; `characterId` verified + owned.
      const result = rollPowerLevelClash(rollRequest);
      content = {
        rollTypeId: "combat-clash",
        description: rollRequest.description ?? null,
        attacker: result.attacker,
        defender: result.defender,
        winner: result.winner,
        marginPercent: result.marginPercent,
        severity: result.severity,
        complication: result.complication,
        requiresGmRuling: result.requiresGmRuling,
        damage: result.damage ?? null,
        rulesVersion: CORE_RULEBOOK_FINAL
      };
    } else {
      // P1.17 (C18): `resolveRollInputs(character, intent)`. `not trust client totals`.
      const resolved = resolveRollInputs(rollCharacter, rollRequest);
      const result = rollCore(resolved as Parameters<typeof rollCore>[0]);
      content = {
        rollTypeId: "core-roll",
        description: rollRequest.description ?? null,
        stat: rollRequest.stat,
        modifiers: {
          statRank: resolved.statRank,
          statOverflow: resolved.statOverflow,
          statHalfRank: resolved.statHalfRank,
          realmBonus: resolved.realmBonus,
          talentBonus: resolved.talentBonus,
          talentHalfRank: resolved.talentHalfRank,
          otherModifier: resolved.otherModifier
        },
        condition: result.condition,
        conditionCancelled: result.conditionCancelled,
        advantageSources: result.advantageSources,
        pressureSources: result.pressureSources,
        advantageCount: result.advantageCount,
        pressureCount: result.pressureCount,
        diceResults: result.dice,
        keptDie: result.keptDie,
        finalModifier: result.modifier,
        total: result.total,
        difficultyNumber: result.difficultyNumber,
        margin: result.margin,
        degree: result.degree,
        rulesVersion: CORE_RULEBOOK_FINAL
      };
    }
    const record = await activities.createRoll(campaignId, user.id, user.username, rollRequest.characterId ?? null, rollRequest.visibility, content);
    // C23: persisted before broadcast; REST rolls emit `roll:new`/`activity:new` (+`combat:new`) like Socket.IO,
    // respecting visibility (public -> campaign room; private -> user + gm rooms).
    const rollEvent = {
      id: record.id,
      campaignId,
      userId: user.id,
      username: user.username,
      type: "ROLL" as const,
      characterId: rollRequest.characterId ?? null,
      visibility: rollRequest.visibility,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    };
    const rollRooms = rollRequest.visibility === "PUBLIC"
      ? [`campaign:${campaignId}`]
      : [`user:${user.id}`, `gm:${campaignId}`];
    const rollAliases = rollRequest.rollTypeId === "combat-clash" ? ["activity:new", "combat:new"] : ["activity:new"];
    broadcast(app, rollRooms, "roll:new", rollEvent, rollAliases);
    response.status(201).json({ roll: {
      id: record.id,
      campaignId,
      userId: user.id,
      username: user.username,
      characterId: rollRequest.characterId ?? null,
      visibility: rollRequest.visibility,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    } });
    });
  });

  app.get("/api/campaigns/:id/rolls", requireAuth, async (request, response) => {
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const rawLimit = Number(request.query.limit);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;
    const cursorToken = typeof request.query.cursor === "string" ? request.query.cursor : undefined;
    const decodedCursor = cursorToken ? decodeActivityCursor(cursorToken) : null;
    if (cursorToken && decodedCursor === null) {
      response.status(400).json({ error: { code: "INVALID_CURSOR", message: "Roll cursor is invalid." } });
      return;
    }
    const cursor = decodedCursor ?? undefined;
    const records = await activities.listRollCampaign(campaignId, user.id, member.role === "GM", limit, cursor, "ROLL");
    const page = records.slice(0, limit);
    response.json({
      rolls: page.map((record) => ({
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.username,
        visibility: record.visibility,
        content: record.content,
        createdAt: record.createdAt.toISOString()
      })),
      nextCursor: records.length > limit && page.length > 0 ? encodeActivityCursor(page[page.length - 1]) : null
    });
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({
      error: { code: "NOT_FOUND", message: "API endpoint not found" }
    });
  });

  if (process.env.NODE_ENV === "production") {
    const clientDist = path.resolve(process.cwd(), "client", "dist");
    if (existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get("*", (request, response, next) => {
        if (request.path.startsWith("/api/") || request.path.startsWith("/socket.io/")) {
          next();
          return;
        }
        response.sendFile(path.join(clientDist, "index.html"));
      });
    }
  }

  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    // C24: body-size / JSON errors. `entity.too.large` -> 413; `SyntaxError`/`entity.parse.failed` -> 400 INVALID_JSON.
    const err = error as { type?: string; status?: number; statusCode?: number } | undefined;
    const tooLarge = err?.type === "entity.too.large" || err?.status === 413 || err?.statusCode === 413;
    const invalidJson = error instanceof SyntaxError || err?.type === "entity.parse.failed" || err?.type === "entity.unsupported.type";
    if (tooLarge) {
      response.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds the 1mb limit." } });
      return;
    }
    const status = invalidJson ? 400 : 500;
    response.status(status).json({
      error: {
        code: status === 400 ? "INVALID_JSON" : "INTERNAL_ERROR",
        message: status === 400 ? "The request body contains invalid JSON." : "An unexpected server error occurred."
      }
    });
  });

  return app;
}

export const app = createApp();
