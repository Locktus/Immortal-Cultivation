export interface ChatActivityRecord {
  id: string;
  campaignId: string;
  userId: string;
  username: string;
  characterId?: string | null;
  type: "CHAT" | "ROLL";
  visibility: "PUBLIC" | "PRIVATE";
  content: { message: string } | Record<string, unknown>;
  createdAt: Date;
}

export interface ActivityRepositories {
  listCampaign(campaignId: string, limit: number, cursor?: string): Promise<ChatActivityRecord[]>;
  createChat(campaignId: string, userId: string, username: string, message: string): Promise<ChatActivityRecord>;
  createRoll(campaignId: string, userId: string, username: string, characterId: string | null, visibility: "PUBLIC" | "PRIVATE", content: Record<string, unknown>): Promise<ChatActivityRecord>;
  listRollCampaign(campaignId: string, userId: string, gmId: string, limit: number, cursor?: string): Promise<ChatActivityRecord[]>;
}
