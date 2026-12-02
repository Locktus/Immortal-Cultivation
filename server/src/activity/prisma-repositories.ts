import { Prisma, PrismaClient } from "@prisma/client";
import type { ActivityCursor, ActivityFilter, ActivityRepositories, ChatActivityRecord } from "./types.js";

function cursorWhere(cursor?: ActivityCursor): Prisma.ActivityWhereInput | undefined {
  if (!cursor) return undefined;
  return {
    OR: [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } }
    ]
  };
}

export function createPrismaActivityRepositories(prisma: PrismaClient): ActivityRepositories {
  return {
    listCampaign: async (campaignId, limit, cursor) => {
      const records = await prisma.activity.findMany({
        where: {
          campaignId,
          type: "CHAT",
          visibility: "PUBLIC",
          ...(cursorWhere(cursor) ? { AND: [cursorWhere(cursor)!] } : {})
        },
        include: { user: { select: { username: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1
      });
      return records.map((record) => ({
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.user.username,
        type: "CHAT" as const,
        visibility: "PUBLIC" as const,
        content: record.content as { message: string },
        createdAt: record.createdAt
      }));
    },
    createChat: async (campaignId, userId, username, message) => {
      const record = await prisma.activity.create({
        data: {
          campaignId,
          userId,
          type: "CHAT",
          visibility: "PUBLIC",
          content: { message } as Prisma.InputJsonObject
        },
        include: { user: { select: { username: true } } }
      });
      return {
        id: record.id,
        campaignId: record.campaignId,
        userId: record.userId,
        username: record.user.username,
        type: "CHAT",
        visibility: "PUBLIC",
        content: { message },
        createdAt: record.createdAt
      };
    },
    createRoll: async (campaignId, userId, username, characterId, visibility, content) => {
      const record = await prisma.activity.create({
        data: { campaignId, userId, characterId, type: "ROLL", visibility, content: content as Prisma.InputJsonObject },
        include: { user: { select: { username: true } } }
      });
      return {
        id: record.id, campaignId: record.campaignId, userId: record.userId,
        username: record.user.username, type: "ROLL", visibility: visibility as "PUBLIC" | "PRIVATE",
        content, createdAt: record.createdAt
      };
    },
    listRollCampaign: async (campaignId, userId, isGm, limit, cursor, filter = "ALL") => {
      const visibilityWhere: Prisma.ActivityWhereInput = {
        OR: [{ visibility: "PUBLIC" }, { userId }, ...(isGm ? [{ visibility: "PRIVATE" as const }] : [])]
      };
      const keysetWhere = cursorWhere(cursor);
      const records = await prisma.activity.findMany({
        where: {
          campaignId,
          ...(filter === "ALL" ? {} : { type: filter }),
          AND: [visibilityWhere, ...(keysetWhere ? [keysetWhere] : [])]
        },
        include: { user: { select: { username: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1
      });
      return records.map((record) => ({
        id: record.id, campaignId: record.campaignId, userId: record.userId,
        username: record.user.username, characterId: record.characterId,
        type: record.type === "ROLL" ? "ROLL" : "CHAT",
        visibility: record.visibility === "PRIVATE" ? "PRIVATE" : "PUBLIC",
        content: record.content as Record<string, unknown>,
        createdAt: record.createdAt
      })) as ChatActivityRecord[];
    }
  };
}
