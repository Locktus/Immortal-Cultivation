import { randomUUID } from "node:crypto";
import { isOlderActivity } from "./cursors.js";
import type { ActivityCursor, ActivityFilter, ActivityRepositories, ChatActivityRecord } from "./types.js";

function newestFirst(left: ChatActivityRecord, right: ChatActivityRecord) {
  return right.createdAt.getTime() - left.createdAt.getTime() || right.id.localeCompare(left.id);
}

export class MemoryActivityRepositories implements ActivityRepositories {
  private records = new Map<string, ChatActivityRecord[]>();

  async listCampaign(campaignId: string, limit: number, cursor?: ActivityCursor) {
    let records = [...(this.records.get(campaignId) ?? [])]
      .filter((record) => record.type === "CHAT" && record.visibility === "PUBLIC")
      .sort(newestFirst);
    if (cursor) records = records.filter((record) => isOlderActivity(record, cursor));
    return records.slice(0, limit + 1);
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
  async listRollCampaign(campaignId: string, userId: string, isGm: boolean, limit: number, cursor?: ActivityCursor, filter: ActivityFilter = "ALL") {
    let records = [...(this.records.get(campaignId) ?? [])]
      .filter((record) => (filter === "ALL" || record.type === filter) &&
        (record.visibility === "PUBLIC" || record.userId === userId || isGm))
      .sort(newestFirst);
    if (cursor) records = records.filter((record) => isOlderActivity(record, cursor));
    return records.slice(0, limit + 1);
  }
}
