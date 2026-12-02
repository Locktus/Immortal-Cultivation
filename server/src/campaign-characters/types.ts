export interface CampaignCharacterRecord {
  id: string;
  campaignId: string;
  ownerId: string;
  sourcePersonalCharacterId: string | null;
  name: string;
  characterData: Record<string, unknown>;
  rulesVersion: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CampaignCharacterRepositories {
  list(campaignId: string): Promise<CampaignCharacterRecord[]>;
  findById(campaignId: string, characterId: string): Promise<CampaignCharacterRecord | null>;
  create(campaignId: string, ownerId: string, input: { name: string; characterData: Record<string, unknown>; rulesVersion?: string; sourcePersonalCharacterId?: string }): Promise<CampaignCharacterRecord>;
  copyFromPersonal(campaignId: string, ownerId: string, personal: { id: string; name: string; characterData: Record<string, unknown>; rulesVersion: string | null }): Promise<CampaignCharacterRecord>;
  update(campaignId: string, characterId: string, input: { name?: string; characterData?: Record<string, unknown>; rulesVersion?: string }): Promise<CampaignCharacterRecord | null>;
  softDelete(campaignId: string, characterId: string): Promise<boolean>;
  addHistory(characterId: string, userId: string, eventType: string, description: string, previousData?: Record<string, unknown>, newData?: Record<string, unknown>): Promise<void>;
  listHistory(characterId: string): Promise<Array<{ id: string; userId: string; eventType: string; description: string; previousData: Record<string, unknown> | null; newData: Record<string, unknown> | null; createdAt: Date }>>;
}
