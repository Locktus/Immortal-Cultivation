import { Prisma, PrismaClient } from "@prisma/client";
import type { CharacterRepositories, PersonalCharacterRecord } from "./types.js";

function mapCharacter(character: { id: string; ownerId: string; name: string; characterData: Prisma.JsonValue; rulesVersion: string | null; createdAt: Date; updatedAt: Date; deletedAt: Date | null }): PersonalCharacterRecord {
  return {
    ...character,
    characterData: character.characterData as Record<string, unknown>
  };
}

export function createPrismaCharacterRepositories(prisma: PrismaClient): CharacterRepositories {
  return {
    async list(ownerId) {
      const characters = await prisma.personalCharacter.findMany({
        where: { ownerId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      });
      return characters.map(mapCharacter);
    },
    async findById(ownerId, id) {
      const character = await prisma.personalCharacter.findFirst({ where: { id, ownerId, deletedAt: null } });
      return character ? mapCharacter(character) : null;
    },
    async create(ownerId, input) {
      const character = await prisma.personalCharacter.create({
        data: {
          ownerId,
          name: input.name,
          characterData: input.characterData as Prisma.InputJsonValue,
          rulesVersion: input.rulesVersion
        }
      });
      return mapCharacter(character);
    },
    async update(ownerId, id, input) {
      const existing = await prisma.personalCharacter.findFirst({ where: { id, ownerId, deletedAt: null } });
      if (!existing) return null;
      const character = await prisma.personalCharacter.update({
        where: { id },
        data: {
          name: input.name,
          characterData: input.characterData as Prisma.InputJsonValue | undefined,
          rulesVersion: input.rulesVersion
        }
      });
      return mapCharacter(character);
    },
    async softDelete(ownerId, id) {
      const existing = await prisma.personalCharacter.findFirst({ where: { id, ownerId, deletedAt: null } });
      if (!existing) return false;
      await prisma.personalCharacter.update({ where: { id }, data: { deletedAt: new Date() } });
      return true;
    },
    async duplicate(ownerId, id) {
      const existing = await prisma.personalCharacter.findFirst({ where: { id, ownerId, deletedAt: null } });
      if (!existing) return null;
      const character = await prisma.personalCharacter.create({
        data: {
          ownerId,
          name: `${existing.name} (Copy)`,
          characterData: existing.characterData as Prisma.InputJsonValue,
          rulesVersion: existing.rulesVersion
        }
      });
      return mapCharacter(character);
    }
  };
}
