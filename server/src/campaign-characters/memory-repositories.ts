import { randomUUID } from "node:crypto";
import type { CampaignCharacterRepositories, CampaignCharacterRecord } from "./types.js";

export class MemoryCampaignCharacterRepositories implements CampaignCharacterRepositories {
  private characters = new Map<string, CampaignCharacterRecord>();
  private history = new Map<string, Array<{ id: string; userId: string; eventType: string; description: string; previousData: Record<string, unknown> | null; newData: Record<string, unknown> | null; createdAt: Date }>>();

  async list(campaignId: string) {
    return [...this.characters.values()].filter((item) => item.campaignId === campaignId && !item.deletedAt).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }
  async findById(campaignId: string, characterId: string) {
    const item = this.characters.get(characterId);
    return item && item.campaignId === campaignId && !item.deletedAt ? item : null;
  }
  async create(campaignId: string, ownerId: string, input: { name: string; characterData: Record<string, unknown>; rulesVersion?: string; sourcePersonalCharacterId?: string }) {
    const now = new Date();
    const item: CampaignCharacterRecord = {
      id: randomUUID(), campaignId, ownerId, sourcePersonalCharacterId: input.sourcePersonalCharacterId ?? null,
      name: input.name, characterData: structuredClone(input.characterData),
      rulesVersion: input.rulesVersion ?? null, createdAt: now, updatedAt: now, deletedAt: null
    };
    this.characters.set(item.id, item);
    await this.addHistory(item.id, ownerId, "CREATED", "Campaign character created");
    return item;
  }
  async copyFromPersonal(campaignId: string, ownerId: string, personal: { id: string; name: string; characterData: Record<string, unknown>; rulesVersion: string | null }) {
    return this.create(campaignId, ownerId, {
      name: personal.name,
      characterData: structuredClone(personal.characterData),
      rulesVersion: personal.rulesVersion ?? undefined,
      sourcePersonalCharacterId: personal.id
    });
  }
  async update(campaignId: string, characterId: string, input: { name?: string; characterData?: Record<string, unknown>; rulesVersion?: string }) {
    const existing = await this.findById(campaignId, characterId);
    if (!existing) return null;
    const updated = {
      ...existing,
      name: input.name ?? existing.name,
      characterData: input.characterData ? structuredClone(input.characterData) : existing.characterData,
      rulesVersion: input.rulesVersion ?? existing.rulesVersion,
      updatedAt: new Date()
    };
    this.characters.set(characterId, updated);
    return updated;
  }
  async softDelete(campaignId: string, characterId: string) {
    const existing = await this.findById(campaignId, characterId);
    if (!existing) return false;
    this.characters.set(characterId, { ...existing, deletedAt: new Date(), updatedAt: new Date() });
    return true;
  }
  async addHistory(characterId: string, userId: string, eventType: string, description: string, previousData?: Record<string, unknown>, newData?: Record<string, unknown>) {
    const records = this.history.get(characterId) ?? [];
    records.push({ id: randomUUID(), userId, eventType, description, previousData: previousData ?? null, newData: newData ?? null, createdAt: new Date() });
    this.history.set(characterId, records);
  }
  async listHistory(characterId: string) { return this.history.get(characterId) ?? []; }
}
