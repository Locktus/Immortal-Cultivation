import { createServer } from "node:http";
import { Server, type Socket } from "socket.io";
import { PrismaClient } from "@prisma/client";
import { app } from "./app.js";
import { createPrismaAuthRepositories } from "./auth/prisma-repositories.js";
import { createPrismaCampaignRepositories } from "./campaigns/prisma-repositories.js";
import { createPrismaActivityRepositories } from "./activity/prisma-repositories.js";
import { hashSessionToken, readCookie, SESSION_COOKIE_NAME } from "./auth/session.js";
import { rollCore, rollPowerLevelClash } from "./rules/dice.js";
import { createPrismaCampaignCharacterRepositories } from "./campaign-characters/prisma-repositories.js";
import { SocketCombatClashSchema, SocketCoreRollSchema } from "./schemas/rolls.js";
import { CORE_RULEBOOK_FINAL } from "@immortal-cultivation/shared";
import { decodeActivityCursor, encodeActivityCursor } from "./activity/cursors.js";
import type { ActivityFilter, ChatActivityRecord } from "./activity/types.js";

// C23: canonical `campaign:error` + `campaign:joined`; `chat:*`/`roll:*` aliases retained for compatibility.
function emitCampaignError(socket: Socket, payload: { code: string; message: string }) {
  socket.emit("campaign:error", payload);
  socket.emit("chat:error", payload);
}

function mapActivityRecord(record: ChatActivityRecord) {
  return {
    id: record.id,
    campaignId: record.campaignId,
    userId: record.userId,
    username: record.username,
    characterId: record.characterId ?? null,
    type: record.type,
    visibility: record.visibility,
    content: record.content,
    createdAt: record.createdAt.toISOString()
  };
}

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

app.set("io", io);

// C24: in-memory socket idempotency store (not distributed).
const socketIdempotency = new Map<string, unknown>();

io.on("connection", (socket) => {
  const cookieHeader = socket.handshake.headers.cookie;
  const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
  socket.data.authenticated = false;

  // C23: `campaign:join` is the canonical name; `join-campaign` kept as back-compatible alias.
const joinCampaign = async (payload: { campaignId?: unknown }) => {
    if (typeof payload?.campaignId !== "string") {
      emitCampaignError(socket, { code: "INVALID_REQUEST", message: "A campaign ID is required." });
      return;
    }
    if (!token) {
      emitCampaignError(socket, { code: "UNAUTHENTICATED", message: "Authentication is required." });
      return;
    }

    const session = await authRepositories.findSessionByTokenHash(hashSessionToken(token));
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      emitCampaignError(socket, { code: "SESSION_EXPIRED", message: "Your session has expired." });
      return;
    }
    const user = await authRepositories.findUserById(session.userId);
    if (!user) {
      emitCampaignError(socket, { code: "UNAUTHENTICATED", message: "Authentication is required." });
      return;
    }
    const member = await campaignRepositories.getMember(payload.campaignId, user.id);
    if (!member) {
      emitCampaignError(socket, { code: "CAMPAIGN_NOT_FOUND", message: "Campaign not found." });
      return;
    }

    socket.data.authenticated = true;
    socket.data.user = user;
    socket.data.campaignId = payload.campaignId;
    await socket.join(`campaign:${payload.campaignId}`);
    await socket.join(`user:${user.id}`);
    if (member.role === "GM") await socket.join(`gm:${payload.campaignId}`);
    // C23: canonical `campaign:joined` + `campaign:error`; `chat:*` aliases retained.
    socket.emit("campaign:joined", { campaignId: payload.campaignId });
    socket.emit("chat:joined", { campaignId: payload.campaignId });
  };
socket.on("join-campaign", joinCampaign);
socket.on("campaign:join", joinCampaign);

// C23: leave campaign rooms; clean up GM room; clear campaign-scoped state.
socket.on("campaign:leave", async (payload: { campaignId?: unknown }) => {
    const campaignId = typeof payload?.campaignId === "string" ? payload.campaignId : socket.data.campaignId;
    if (typeof campaignId !== "string") {
      emitCampaignError(socket, { code: "INVALID_REQUEST", message: "A campaign ID is required." });
      return;
    }
    await socket.leave(`campaign:${campaignId}`);
    await socket.leave(`gm:${campaignId}`);
    if (socket.data.campaignId === campaignId) {
      socket.data.authenticated = false;
      socket.data.campaignId = undefined;
    }
    socket.emit("campaign:left", { campaignId });
  });

  // C23: reconnect / missed-activity recovery. Persisted, visibility-filtered replay.
socket.on("activity:request", async (payload: { campaignId?: unknown; limit?: unknown; cursor?: unknown; filter?: unknown }) => {
    if (!socket.data.authenticated || typeof payload?.campaignId !== "string") {
      emitCampaignError(socket, { code: "FORBIDDEN", message: "Join the campaign room before requesting activity." });
      return;
    }
    const campaignId = payload.campaignId;
    if (campaignId !== socket.data.campaignId) {
      emitCampaignError(socket, { code: "FORBIDDEN", message: "You have not joined this campaign." });
      return;
    }
    const user = socket.data.user;
    const member = await campaignRepositories.getMember(campaignId, user.id);
    if (!member) {
      socket.emit("campaign:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      socket.emit("chat:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      return;
    }
    const rawLimit = typeof payload.limit === "number" && Number.isInteger(payload.limit) ? payload.limit : 50;
    const limit = Math.min(Math.max(rawLimit, 1), 100);
    const cursor = typeof payload.cursor === "string" ? decodeActivityCursor(payload.cursor) : null;
    const filter = payload.filter === "CHAT" || payload.filter === "ROLL" ? payload.filter : "ALL";
    const records = await activityRepositories.listRollCampaign(campaignId, user.id, member.role === "GM", limit + 1, cursor ?? undefined, filter);
    const page = records.slice(0, limit);
    const activity = page.map(mapActivityRecord);
    const nextCursor = records.length > limit && page.length > 0 ? encodeActivityCursor(page[page.length - 1]) : null;
    socket.emit("activity:history", { campaignId, activity, nextCursor });
  });

  socket.on("chat:send", async (payload: { campaignId?: unknown; message?: unknown; idempotencyKey?: unknown }) => {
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
    // C24: socket idempotency for chat. `idempotencyKey`; re-emit cached event; no duplicate.
    const idemKey = typeof payload.idempotencyKey === "string" ? payload.idempotencyKey.trim().slice(0, 200) : "";
    const idemStoreKey = `${user.id}:chat:${campaignId}:${idemKey}`;
    if (idemKey) {
      const cached = socketIdempotency.get(idemStoreKey);
      if (cached) {
        socket.emit("chat:new", cached);
        socket.emit("activity:new", cached);
        return;
      }
    }
    const member = await campaignRepositories.getMember(campaignId, user.id);
    if (!member) {
      socket.leave(`campaign:${campaignId}`);
      socket.emit("chat:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      return;
    }
    const record = await activityRepositories.createChat(campaignId, user.id, user.username, payload.message.trim());
    const event = {
      id: record.id,
      campaignId,
      userId: record.userId,
      username: record.username,
      type: "CHAT" as const,
      visibility: "PUBLIC" as const,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    };
    if (idemKey) socketIdempotency.set(idemStoreKey, event);
    // Persisted before broadcast; `chat:new` retained + `activity:new`.
    io.to(`campaign:${campaignId}`).emit("chat:new", event);
    io.to(`campaign:${campaignId}`).emit("activity:new", event);
  });

  const submitRoll = async (payload: unknown) => {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      socket.emit("roll:error", { code: "VALIDATION_ERROR", message: "Invalid roll request." });
      return;
    }
    const candidate = payload as Record<string, unknown>;
    const parsedCombatRoll = candidate.rollTypeId === "combat-clash"
      ? SocketCombatClashSchema.safeParse(candidate)
      : undefined;
    const parsedCoreRoll = parsedCombatRoll
      ? undefined
      : SocketCoreRollSchema.safeParse(candidate);
    const request = parsedCombatRoll?.success
      ? parsedCombatRoll.data
      : parsedCoreRoll?.success
        ? parsedCoreRoll.data
        : null;
    if (!request) {
      socket.emit("roll:error", { code: "VALIDATION_ERROR", message: "Invalid roll request." });
      return;
    }
    if (!socket.data.authenticated || socket.data.campaignId !== request.campaignId) {
      socket.emit("roll:error", { code: "FORBIDDEN", message: "Join the campaign room before rolling." });
      return;
    }
    const campaignId = request.campaignId;
    const user = socket.data.user;
    const member = await campaignRepositories.getMember(campaignId, user.id);
    if (!member) {
      socket.emit("roll:error", { code: "CAMPAIGN_NOT_FOUND", message: "Campaign membership is required." });
      return;
    }
    if (request.visibility === "PRIVATE" && member.role !== "GM") {
      const campaign = await campaignRepositories.findById(campaignId);
      if (!campaign?.allowPlayerPrivateRolls) {
        socket.emit("roll:error", { code: "PRIVATE_ROLLS_NOT_ALLOWED", message: "Private rolls are not allowed." });
        return;
      }
    }
    if (request.characterId) {
      const character = await campaignCharacterRepositories.findById(campaignId, request.characterId);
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
    if (request.rollTypeId === "combat-clash") {
      const result = rollPowerLevelClash(request);
      content = {
        rollTypeId: "combat-clash",
        description: request.description ?? null,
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
      const result = rollCore(request);
      content = {
        rollTypeId: "core-roll",
        description: request.description ?? null,
        stat: request.stat,
        modifiers: {
          statRank: request.statRank,
          statOverflow: request.statOverflow,
          statHalfRank: request.statHalfRank,
          realmBonus: request.realmBonus,
          talentBonus: request.talentBonus,
          talentHalfRank: request.talentHalfRank,
          otherModifier: request.otherModifier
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
    const record = await activityRepositories.createRoll(campaignId, user.id, user.username, request.characterId ?? null, request.visibility, {
      ...content
    });
    const event = {
      id: record.id,
      campaignId,
      userId: record.userId,
      username: record.username,
      type: "ROLL" as const,
      characterId: request.characterId ?? null,
      visibility: record.visibility,
      content: record.content,
      createdAt: record.createdAt.toISOString()
    };
    const isCombat = request.rollTypeId === "combat-clash";
    // Persisted before broadcast. `roll:new` retained + `activity:new`; `combat:new` for combat-clash (C23).
    const emit = (room: string) => {
      io.to(room).emit("roll:new", event);
      io.to(room).emit("activity:new", event);
      if (isCombat) io.to(room).emit("combat:new", event);
    };
    // C24: socket idempotency for rolls. `idempotencyKey`; re-emit cached event; no duplicate.
    const rollIdemKey = typeof candidate.idempotencyKey === "string" ? candidate.idempotencyKey.trim().slice(0, 200) : "";
    const rollIdemStoreKey = `${user.id}:roll:${campaignId}:${rollIdemKey}`;
    if (rollIdemKey) {
      const cachedRoll = socketIdempotency.get(rollIdemStoreKey);
      if (cachedRoll) {
        const rooms = request.visibility === "PUBLIC" ? [`campaign:${campaignId}`] : [`user:${user.id}`, `gm:${campaignId}`];
        for (const room of rooms) { io.to(room).emit("roll:new", cachedRoll); io.to(room).emit("activity:new", cachedRoll); if (isCombat) io.to(room).emit("combat:new", cachedRoll); }
        return;
      }
    }
    if (rollIdemKey) socketIdempotency.set(rollIdemStoreKey, event);
    if (request.visibility === "PUBLIC") emit(`campaign:${campaignId}`);
    else {
      emit(`user:${user.id}`);
      emit(`gm:${campaignId}`);
    }
  };
// C23: `roll:submit` canonical; `roll:request` alias. Shared validation + persist + broadcast.
socket.on("roll:submit", submitRoll);
socket.on("roll:request", submitRoll);
});

httpServer.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on 0.0.0.0:${port}`);
});
