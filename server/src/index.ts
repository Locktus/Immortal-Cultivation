import { createServer } from "node:http";
import { Server } from "socket.io";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { app } from "./app.js";
import { createPrismaAuthRepositories } from "./auth/prisma-repositories.js";
import { createPrismaCampaignRepositories } from "./campaigns/prisma-repositories.js";
import { createPrismaActivityRepositories } from "./activity/prisma-repositories.js";
import { hashSessionToken, readCookie, SESSION_COOKIE_NAME } from "./auth/session.js";
import { rollCore, rollPowerLevelClash } from "./rules/dice.js";
import { createPrismaCampaignCharacterRepositories } from "./campaign-characters/prisma-repositories.js";

const combatSideSchema = z.object({
  name: z.string().trim().min(1).max(80),
  statRank: z.number().int().min(1).max(7),
  realmBonus: z.number().int().min(1).max(28),
  percentageBonus: z.number().min(0).max(100),
  multipliers: z.array(z.number().refine((value) => [0.7, 0.8, 1, 1.2, 1.3].includes(value))).max(4),
  flatModifier: z.number().int().min(-20).max(100),
  attackSpeedRank: z.number().int().min(1).max(20),
  damageRank: z.number().int().min(1).max(20),
  condition: z.enum(["NORMAL", "ADVANTAGE", "PRESSURE"])
});

const combatRollSchema = z.object({
  rollTypeId: z.literal("combat-clash"),
  campaignId: z.string().uuid(),
  characterId: z.string().uuid().optional(),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  attacker: combatSideSchema,
  defender: combatSideSchema,
  realmAdvantageSide: z.enum(["NONE", "ATTACKER", "DEFENDER"]),
  realmGap: z.number().int().min(0).max(2)
}).superRefine((request, context) => {
  if ((request.realmAdvantageSide === "NONE") !== (request.realmGap === 0)) {
    context.addIssue({ code: "custom", message: "Choose a realm gap only when one side has the higher realm." });
  }
});

const port = Number(process.env.PORT) || (process.env.NODE_ENV === "production" ? 10000 : 3001);
const httpServer = createServer(app);
const allowedOrigins = process.env.CLIENT_URL ? [process.env.CLIENT_URL] : ["http://localhost:5173"];
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, credentials: true }
});

const prisma = new PrismaClient();
const authRepositories = createPrismaAuthRepositories(prisma);
const campaignRepositories = createPrismaCampaignRepositories(prisma);
const activityRepositories = createPrismaActivityRepositories(prisma);
const campaignCharacterRepositories = createPrismaCampaignCharacterRepositories(prisma);

io.on("connection", (socket) => {
  const cookieHeader = socket.handshake.headers.cookie;
  const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
  socket.data.authenticated = false;

  socket.on("join-campaign", async (payload: { campaignId?: unknown }) => {
    if (typeof payload?.campaignId !== "string") {
      socket.emit("chat:error", { code: "INVALID_REQUEST", message: "A campaign ID is required." });
      return;
    }
    if (!token) {
      socket.emit("chat:error", { code: "UNAUTHENTICATED", message: "Authentication is required." });
      return;
    }

    const session = await authRepositories.findSessionByTokenHash(hashSessionToken(token));
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      socket.emit("chat:error", { code: "SESSION_EXPIRED", message: "Your session has expired." });
      return;
    }
    const user = await authRepositories.findUserById(session.userId);
    if (!user) {
      socket.emit("chat:error", { code: "UNAUTHENTICATED", message: "Authentication is required." });
      return;
    }
    const member = await campaignRepositories.getMember(payload.campaignId, user.id);
    if (!member) {
      socket.emit("chat:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." });
      return;
    }

    socket.data.authenticated = true;
    socket.data.user = user;
    socket.data.campaignId = payload.campaignId;
    await socket.join(`campaign:${payload.campaignId}`);
    await socket.join(`user:${user.id}`);
    if (member.role === "GM") await socket.join(`gm:${payload.campaignId}`);
    socket.emit("chat:joined", { campaignId: payload.campaignId });
  });

  socket.on("chat:send", async (payload: { campaignId?: unknown; message?: unknown }) => {
    if (!socket.data.authenticated || socket.data.campaignId !== payload?.campaignId) {
      socket.emit("chat:error", { code: "FORBIDDEN", message: "Join the campaign room before sending chat." });
      return;
    }
    if (typeof payload.message !== "string" || payload.message.trim().length < 1 || payload.message.trim().length > 2000) {
      socket.emit("chat:error", { code: "VALIDATION_ERROR", message: "Message must contain 1 to 2000 characters." });
      return;
    }
    const campaignId = payload.campaignId as string;
    const user = socket.data.user;
    const member = await campaignRepositories.getMember(campaignId, user.id);
    if (!member) {
      socket.leave(`campaign:${campaignId}`);
      socket.emit("chat:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      return;
    }
    const record = await activityRepositories.createChat(campaignId, user.id, user.username, payload.message.trim());
    io.to(`campaign:${campaignId}`).emit("chat:new", {
      id: record.id,
      campaignId,
      userId: record.userId,
      username: record.username,
      type: "CHAT",
      visibility: "PUBLIC",
      content: record.content,
      createdAt: record.createdAt.toISOString()
    });
  });

  socket.on("roll:submit", async (payload: {
    rollTypeId?: unknown;
    campaignId?: unknown;
    characterId?: unknown;
    stat?: unknown;
    statRank?: unknown;
    statHalfRank?: unknown;
    realmBonus?: unknown;
    talentBonus?: unknown;
    otherModifier?: unknown;
    difficultyNumber?: unknown;
    condition?: unknown;
    description?: unknown;
    visibility?: unknown;
    attacker?: unknown;
    defender?: unknown;
    realmAdvantageSide?: unknown;
    realmGap?: unknown;
  }) => {
    if (!socket.data.authenticated || socket.data.campaignId !== payload?.campaignId) {
      socket.emit("roll:error", { code: "FORBIDDEN", message: "Join the campaign room before rolling." });
      return;
    }
    const parsedCombatRoll = payload.rollTypeId === "combat-clash" ? combatRollSchema.safeParse(payload) : undefined;
    if (payload.rollTypeId === "combat-clash" && !parsedCombatRoll?.success) {
      socket.emit("roll:error", { code: "VALIDATION_ERROR", message: "Invalid combat roll request." });
      return;
    }
    if (payload.rollTypeId !== "combat-clash" && (
        (payload.rollTypeId !== undefined && payload.rollTypeId !== "core-roll") ||
        typeof payload.stat !== "string" ||
        !["strength", "agility", "willpower"].includes(payload.stat) ||
        typeof payload.statRank !== "number" ||
        payload.statRank < 1 || payload.statRank > 7 ||
        typeof payload.realmBonus !== "number" ||
        payload.realmBonus < 1 || payload.realmBonus > 28 ||
        typeof payload.talentBonus !== "number" ||
        payload.talentBonus < 0 || payload.talentBonus > 5 ||
        typeof payload.difficultyNumber !== "number" ||
        payload.difficultyNumber < 1 || payload.difficultyNumber > 100 ||
        !["NORMAL", "ADVANTAGE", "PRESSURE"].includes(payload.condition as string) ||
        !["PUBLIC", "PRIVATE"].includes(payload.visibility as string))) {
      socket.emit("roll:error", { code: "VALIDATION_ERROR", message: "Invalid roll request." });
      return;
    }
    const campaignId = payload.campaignId as string;
    const user = socket.data.user;
    const member = await campaignRepositories.getMember(campaignId, user.id);
    if (!member) {
      socket.emit("roll:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      return;
    }
    if (payload.visibility === "PRIVATE" && member.role !== "GM") {
      const campaign = await campaignRepositories.findById(campaignId);
      if (!campaign?.allowPlayerPrivateRolls) {
        socket.emit("roll:error", { code: "PRIVATE_ROLLS_NOT_ALLOWED", message: "Private rolls are not allowed." });
        return;
      }
    }
    if (typeof payload.characterId === "string") {
      const character = await campaignCharacterRepositories.findById(campaignId, payload.characterId);
      if (!character) {
        socket.emit("roll:error", { code: "CHARACTER_NOT_FOUND", message: "Campaign character not found." });
        return;
      }
      if (member.role !== "GM" && character.ownerId !== user.id) {
        socket.emit("roll:error", { code: "FORBIDDEN", message: "You may only roll with your own campaign character." });
        return;
      }
    }
    let content: Record<string, unknown>;
    if (parsedCombatRoll?.success) {
      const request = parsedCombatRoll.data;
      const result = rollPowerLevelClash(request);
      content = {
        rollTypeId: "combat-clash",
        description: request.description ?? null,
        attacker: result.attacker,
        defender: result.defender,
        winner: result.winner,
        marginPercent: result.marginPercent,
        severity: result.severity,
        damage: result.damage ?? null,
        rulesVersion: "core-rulebook-final"
      };
    } else {
      const result = rollCore({
        statRank: payload.statRank as number,
        statHalfRank: payload.statHalfRank === true,
        realmBonus: payload.realmBonus as number,
        talentBonus: payload.talentBonus as number,
        otherModifier: typeof payload.otherModifier === "number" ? payload.otherModifier : 0,
        difficultyNumber: payload.difficultyNumber as number,
        condition: payload.condition as "NORMAL" | "ADVANTAGE" | "PRESSURE",
        description: typeof payload.description === "string" ? payload.description : undefined
      });
      content = {
        rollTypeId: "core-roll",
        description: typeof payload.description === "string" ? payload.description : null,
        stat: payload.stat,
        modifiers: { statRank: payload.statRank, statHalfRank: payload.statHalfRank === true, realmBonus: payload.realmBonus, talentBonus: payload.talentBonus, otherModifier: typeof payload.otherModifier === "number" ? payload.otherModifier : 0 },
        condition: payload.condition,
        diceResults: result.dice,
        keptDie: result.keptDie,
        finalModifier: result.modifier,
        total: result.total,
        difficultyNumber: result.difficultyNumber,
        margin: result.margin,
        degree: result.degree,
        rulesVersion: "core-rulebook-final"
      };
    }
    const record = await activityRepositories.createRoll(campaignId, user.id, user.username, typeof payload.characterId === "string" ? payload.characterId : null, payload.visibility as "PUBLIC" | "PRIVATE", {
      ...content
    });
    const event = {
      id: record.id,
      campaignId,
      userId: record.userId,
      username: record.username,
      characterId: typeof payload.characterId === "string" ? payload.characterId : null,
      visibility: record.visibility,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    };
    if (payload.visibility === "PUBLIC") io.to(`campaign:${campaignId}`).emit("roll:new", event);
    else {
      io.to(`user:${user.id}`).emit("roll:new", event);
      io.to(`gm:${campaignId}`).emit("roll:new", event);
    }
  });
});

httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${port}`);
});
