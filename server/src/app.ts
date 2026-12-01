import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import express, { NextFunction, Request, Response } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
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
import { ancestries, backgrounds, physiques, rank1Spells, startingMartialArts } from "./rules/character-creation.js";
import { calculateCharacterCreation } from "./rules/character-calculations.js";
import { createPrismaCampaignRepositories } from "./campaigns/prisma-repositories.js";
import type { CampaignRepositories } from "./campaigns/types.js";
import { createPrismaCampaignCharacterRepositories } from "./campaign-characters/prisma-repositories.js";
import type { CampaignCharacterRepositories } from "./campaign-characters/types.js";
import { createPrismaActivityRepositories } from "./activity/prisma-repositories.js";
import type { ActivityRepositories } from "./activity/types.js";
import { rollCore } from "./rules/dice.js";
import {
  applyComprehensionDiscount,
  applyDailyXP,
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
  description: z.string().trim().max(2000).optional().default("")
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

const coreRollSchema = z.object({
  rollTypeId: z.literal("core-roll"),
  characterId: z.string().uuid().optional(),
  description: z.string().trim().max(500).optional(),
  stat: z.enum(["strength", "agility", "willpower"]),
  statRank: z.number().int().min(1).max(7),
  statHalfRank: z.boolean().optional().default(false),
  realmBonus: z.number().int().min(1).max(28),
  talentBonus: z.number().int().min(0).max(16),
  otherModifier: z.number().int().min(-20).max(20).optional().default(0),
  difficultyNumber: z.number().int().min(1).max(100),
  condition: z.enum(["NORMAL", "ADVANTAGE", "PRESSURE"]).optional().default("NORMAL"),
  visibility: z.enum(["PUBLIC", "PRIVATE"])
});

const campaignCharacterCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  characterData: z.record(z.unknown()).optional().default({}),
  rulesVersion: z.string().trim().max(30).optional()
});

const campaignCharacterUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  characterData: z.record(z.unknown()).optional(),
  rulesVersion: z.string().trim().max(30).optional()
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
}).refine((value) => Object.keys(value).length > 1);

const characterSchema = z.object({
  name: z.string().trim().min(1).max(80),
  characterData: z.record(z.unknown()).optional().default({}),
  rulesVersion: z.string().trim().max(30).optional()
});

const characterUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  characterData: z.record(z.unknown()).optional(),
  rulesVersion: z.string().trim().max(30).optional()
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
  if (state.status !== "COMPLETE") return null;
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

  app.use(express.json());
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
      rulesVersion: "codex-working-draft-source-extracted",
      startingCP: 5,
      freeStatPoints: 3,
      freeTalentPoints: 3,
      ancestries,
      backgrounds,
      physiques,
      rank1Spells,
      startingMartialArts
    });
  });

  app.post("/api/rules/character-creation/calculate", (request, response) => {
    const result = calculateCharacterCreation(request.body);
    response.json(result);
  });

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
    const character = await characters.create(owner.id, parsed.data);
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
    const character = await characters.update(owner.id, routeParam(request.params.id), parsed.data);
    if (!character) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
    response.json({ character: safeCharacter(character) });
  });

  app.delete("/api/characters/:id", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const deleted = await characters.softDelete(owner.id, routeParam(request.params.id));
    if (!deleted) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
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
    delete next.historyDescription;
    const characterData = { ...character.characterData, progression: next };
    const updated = await characters.update(owner.id, characterId, { characterData });
    response.json({
      character: updated ? safeCharacter(updated) : null,
      previousProgression: previous,
      newProgression: next
    });
  });

  app.post("/api/characters/:id/duplicate", requireAuth, async (request, response) => {
    const owner = authenticatedUsers.get(request)!;
    const character = await characters.duplicate(owner.id, routeParam(request.params.id));
    if (!character) {
      response.status(404).json({
        error: { code: "CHARACTER_NOT_FOUND", message: "Character not found." }
      });
      return;
    }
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
    const character = await campaignCharacters.create(campaignId, user.id, parsed.data);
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
    const character = await campaignCharacters.copyFromPersonal(campaignId, user.id, personal);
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
    } });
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
    const cursor = typeof request.query.cursor === "string" ? request.query.cursor : undefined;
    const filter = request.query.filter === "CHAT" || request.query.filter === "ROLL" ? request.query.filter : "ALL";
    const records = await activities.listRollCampaign(
      campaignId,
      user.id,
      member.role === "GM" ? user.id : "",
      limit,
      cursor
    );
    const filtered = records.filter((record) => filter === "ALL" || record.type === filter);
    response.json({
      activity: filtered.map((record) => ({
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
      nextCursor: records.length === limit ? records[records.length - 1]?.id : null
    });
  });

  app.post("/api/campaigns/:id/activity/chat", requireAuth, async (request, response) => {
    const parsed = chatSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    if (!await campaigns.getMember(campaignId, user.id)) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    const record = await activities.createChat(campaignId, user.id, user.username, parsed.data.message);
    response.status(201).json({
      activity: {
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.username,
        type: record.type,
        visibility: record.visibility,
        content: record.content,
        createdAt: record.createdAt.toISOString()
      }
    });
  });

  app.post("/api/campaigns/:id/rolls", requireAuth, async (request, response) => {
    const parsed = coreRollSchema.safeParse(request.body);
    if (!parsed.success) { validationError(response, parsed.error); return; }
    const user = authenticatedUsers.get(request)!;
    const campaignId = routeParam(request.params.id);
    const member = await campaigns.getMember(campaignId, user.id);
    if (!member) {
      response.status(404).json({ error: { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." } });
      return;
    }
    if (parsed.data.visibility === "PRIVATE" && member.role !== "GM") {
      const campaign = await campaigns.findById(campaignId);
      if (!campaign?.allowPlayerPrivateRolls) {
        response.status(403).json({ error: { code: "PRIVATE_ROLLS_NOT_ALLOWED", message: "Private rolls are not allowed for players in this campaign." } });
        return;
      }
    }
    if (parsed.data.characterId) {
      const character = await campaignCharacters.findById(campaignId, parsed.data.characterId);
      if (!character) {
        response.status(404).json({ error: { code: "CHARACTER_NOT_FOUND", message: "Campaign character not found." } });
        return;
      }
      if (member.role !== "GM" && character.ownerId !== user.id) {
        response.status(403).json({ error: { code: "FORBIDDEN", message: "You may only roll with your own campaign character." } });
        return;
      }
    }
    const result = rollCore(parsed.data);
    const record = await activities.createRoll(campaignId, user.id, user.username, parsed.data.characterId ?? null, parsed.data.visibility, {
      rollTypeId: "core-roll",
      description: parsed.data.description ?? null,
      stat: parsed.data.stat,
      modifiers: {
        statRank: parsed.data.statRank,
        statHalfRank: parsed.data.statHalfRank,
        realmBonus: parsed.data.realmBonus,
        talentBonus: parsed.data.talentBonus,
        otherModifier: parsed.data.otherModifier
      },
      condition: parsed.data.condition,
      diceResults: result.dice,
      keptDie: result.keptDie,
      finalModifier: result.modifier,
      total: result.total,
      difficultyNumber: result.difficultyNumber,
      margin: result.margin,
      degree: result.degree,
      rulesVersion: "core-rulebook-final"
    });
    response.status(201).json({ roll: {
      id: record.id,
      campaignId,
      userId: user.id,
      username: user.username,
      characterId: parsed.data.characterId ?? null,
      visibility: parsed.data.visibility,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    } });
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
    const cursor = typeof request.query.cursor === "string" ? request.query.cursor : undefined;
    const records = await activities.listRollCampaign(campaignId, user.id, member.role === "GM" ? user.id : "", limit, cursor);
    response.json({
      rolls: records.filter((record) => record.type === "ROLL").map((record) => ({
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.username,
        visibility: record.visibility,
        content: record.content,
        createdAt: record.createdAt.toISOString()
      })),
      nextCursor: records.length === limit ? records[records.length - 1]?.id : null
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
    const status = error instanceof SyntaxError ? 400 : 500;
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
