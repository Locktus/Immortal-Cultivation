import { Prisma, PrismaClient } from "@prisma/client";
import type { CampaignCharacterRepositories, CampaignCharacterRecord } from "./types.js";

function mapCharacter(character: { id: string; campaignId: string; ownerId: string; sourcePersonalCharacterId: string | null; name: string; characterData: Prisma.JsonValue; rulesVersion: string | null; createdAt: Date; updatedAt: Date; deletedAt: Date | null }): CampaignCharacterRecord {
  return { ...character, characterData: character.characterData as Record<string, unknown> };
}

export function createPrismaCampaignCharacterRepositories(prisma: PrismaClient): CampaignCharacterRepositories {
  return {
    list: async (campaignId) => (await prisma.campaignCharacter.findMany({ where: { campaignId, deletedAt: null }, orderBy: { updatedAt: "desc" } })).map(mapCharacter),
    findById: async (campaignId, characterId) => {
      const item = await prisma.campaignCharacter.findFirst({ where: { campaignId, id: characterId, deletedAt: null } });
      return item ? mapCharacter(item) : null;
    },
    create: async (campaignId, ownerId, input) => mapCharacter(await prisma.campaignCharacter.create({
      data: { campaignId, ownerId, name: input.name, characterData: input.characterData as Prisma.InputJsonValue, rulesVersion: input.rulesVersion, sourcePersonalCharacterId: input.sourcePersonalCharacterId }
    })),
    copyFromPersonal: async (campaignId, ownerId, personal) => mapCharacter(await prisma.campaignCharacter.create({
      data: { campaignId, ownerId, name: personal.name, characterData: personal.characterData as Prisma.InputJsonValue, rulesVersion: personal.rulesVersion, sourcePersonalCharacterId: personal.id }
    })),
    update: async (campaignId, characterId, input) => {
      const existing = await prisma.campaignCharacter.findFirst({ where: { campaignId, id: characterId, deletedAt: null } });
      if (!existing) return null;
      return mapCharacter(await prisma.campaignCharacter.update({
        where: { id: characterId },
        data: { name: input.name, characterData: input.characterData as Prisma.InputJsonValue | undefined, rulesVersion: input.rulesVersion }
      }));
    },
    softDelete: async (campaignId, characterId) => {
      const existing = await prisma.campaignCharacter.findFirst({ where: { campaignId, id: characterId, deletedAt: null } });
      if (!existing) return false;
      await prisma.campaignCharacter.update({ where: { id: characterId }, data: { deletedAt: new Date() } });
      return true;
    },
    addHistory: async (characterId, userId, eventType, description, previousData, newData) => {
      await prisma.characterHistory.create({
        data: { campaignCharacterId: characterId, userId, eventType, description, previousData: previousData as Prisma.InputJsonValue | undefined, newData: newData as Prisma.InputJsonValue | undefined }
      });
    },
    listHistory: async (characterId) => (await prisma.characterHistory.findMany({ where: { campaignCharacterId: characterId }, orderBy: { createdAt: "desc" } })).map((item) => ({
      id: item.id, userId: item.userId, eventType: item.eventType, description: item.description,
      previousData: item.previousData as Record<string, unknown> | null,
      newData: item.newData as Record<string, unknown> | null,
      createdAt: item.createdAt
    }))
  };
}
