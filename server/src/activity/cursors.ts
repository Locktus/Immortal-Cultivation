import type { ActivityCursor, ChatActivityRecord } from "./types.js";

export function encodeActivityCursor(record: Pick<ChatActivityRecord, "id" | "createdAt">) {
  return Buffer.from(JSON.stringify({ id: record.id, createdAt: record.createdAt.toISOString() })).toString("base64url");
}

export function decodeActivityCursor(token: string): ActivityCursor | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
    if (!value || typeof value !== "object") return null;
    const cursor = value as { id?: unknown; createdAt?: unknown };
    if (typeof cursor.id !== "string" || typeof cursor.createdAt !== "string") return null;
    const createdAt = new Date(cursor.createdAt);
    if (!Number.isFinite(createdAt.getTime())) return null;
    return { id: cursor.id, createdAt };
  } catch {
    return null;
  }
}

export function isOlderActivity(record: Pick<ChatActivityRecord, "id" | "createdAt">, cursor: ActivityCursor) {
  const recordTime = record.createdAt.getTime();
  const cursorTime = cursor.createdAt.getTime();
  return recordTime < cursorTime || (recordTime === cursorTime && record.id < cursor.id);
}