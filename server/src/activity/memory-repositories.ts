import { randomUUID } from "node:crypto";
import type { ActivityRepositories, ChatActivityRecord } from "./types.js";

export class MemoryActivityRepositories implements ActivityRepositories {
  private records = new Map<string, ChatActivityRecord[]>();

  async listCampaign(campaignId: string, limit: number, cursor?: string) {
    let records = [...(this.records.get(campaignId) ?? [])].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    if (cursor) {
      const index = records.findIndex((record) => record.id === cursor);
      if (index >= 0) records = records.slice(index + 1);
    }
    return records.slice(0, limit);
  }
  async createChat(campaignId: string, userId: string, username: string, message: string) {
    const record: ChatActivityRecord = {
      id: randomUUID(), campaignId, userId, username, type: "CHAT", visibility: "PUBLIC",
      content: { message }, createdAt: new Date()
    };
    const records = this.records.get(campaignId) ?? [];
    records.push(record);
    this.records.set(campaignId, records);
    return record;
  }
  async createRoll(campaignId: string, userId: string, username: string, characterId: string | null, visibility: "PUBLIC" | "PRIVATE", content: Record<string, unknown>) {
    const record = {
      id: randomUUID(), campaignId, userId, username, characterId, type: "ROLL" as const, visibility,
      content, createdAt: new Date()
    };
    const records = this.records.get(campaignId) ?? [];
    records.push(record as ChatActivityRecord);
    this.records.set(campaignId, records);
    return record as ChatActivityRecord;
  }
  async listRollCampaign(campaignId: string, userId: string, gmId: string, limit: number, cursor?: string) {
    let records = [...(this.records.get(campaignId) ?? [])].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    records = records.filter((record) => record.visibility === "PUBLIC" || record.userId === userId || gmId === userId);
    if (cursor) {
      const index = records.findIndex((record) => record.id === cursor);
      if (index >= 0) records = records.slice(index + 1);
    }
    return records.slice(0, limit);
  }
}
