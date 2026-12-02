import { randomUUID } from "node:crypto";
import type { CharacterHistoryRecord, CharacterRepositories, PersonalCharacterRecord } from "./types.js";

export class MemoryCharacterRepositories implements CharacterRepositories {
  private readonly characters = new Map<string, PersonalCharacterRecord>();
  private readonly history = new Map<string, CharacterHistoryRecord[]>();

  async list(ownerId: string) {
    return [...this.characters.values()]
      .filter((character) => character.ownerId === ownerId && !character.deletedAt)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async findById(ownerId: string, id: string) {
    const character = this.characters.get(id);
    return character && character.ownerId === ownerId && !character.deletedAt ? character : null;
  }

  async create(ownerId: string, input: { name: string; characterData: Record<string, unknown>; rulesVersion?: string }) {
    const now = new Date();
    const character: PersonalCharacterRecord = {
      id: randomUUID(),
      ownerId,
      name: input.name,
      characterData: structuredClone(input.characterData),
      rulesVersion: input.rulesVersion ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    };
    this.characters.set(character.id, character);
    return character;
  }

  async update(ownerId: string, id: string, input: { name?: string; characterData?: Record<string, unknown>; rulesVersion?: string }) {
    const existing = await this.findById(ownerId, id);
    if (!existing) return null;
    const updated: PersonalCharacterRecord = {
      ...existing,
      name: input.name ?? existing.name,
      characterData: input.characterData ? structuredClone(input.characterData) : existing.characterData,
      rulesVersion: input.rulesVersion ?? existing.rulesVersion,
      updatedAt: new Date()
    };
    this.characters.set(id, updated);
    return updated;
  }

  async softDelete(ownerId: string, id: string) {
    const existing = await this.findById(ownerId, id);
    if (!existing) return false;
    this.characters.set(id, { ...existing, deletedAt: new Date(), updatedAt: new Date() });
    return true;
  }

  async duplicate(ownerId: string, id: string) {
    const existing = await this.findById(ownerId, id);
    if (!existing) return null;
    return this.create(ownerId, {
      name: `${existing.name} (Copy)`,
      characterData: structuredClone(existing.characterData),
      rulesVersion: existing.rulesVersion ?? undefined
    });
  }

  async addHistory(characterId: string, userId: string, eventType: string, description: string, previousData?: Record<string, unknown>, newData?: Record<string, unknown>) {
    const records = this.history.get(characterId) ?? [];
    records.push({
      id: randomUUID(),
      userId,
      eventType,
      description,
      previousData: previousData ? structuredClone(previousData) : null,
      newData: newData ? structuredClone(newData) : null,
      createdAt: new Date()
    });
    this.history.set(characterId, records);
  }

  async listHistory(characterId: string) {
    return [...(this.history.get(characterId) ?? [])].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
