export interface PersonalCharacterRecord {
  id: string;
  ownerId: string;
  name: string;
  characterData: Record<string, unknown>;
  rulesVersion: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface CharacterHistoryRecord {
  id: string;
  userId: string;
  eventType: string;
  description: string;
  previousData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  createdAt: Date;
}

export interface CharacterRepositories {
  list(ownerId: string): Promise<PersonalCharacterRecord[]>;
  findById(ownerId: string, id: string): Promise<PersonalCharacterRecord | null>;
  create(ownerId: string, input: { name: string; characterData: Record<string, unknown>; rulesVersion?: string }): Promise<PersonalCharacterRecord>;
  update(ownerId: string, id: string, input: { name?: string; characterData?: Record<string, unknown>; rulesVersion?: string }): Promise<PersonalCharacterRecord | null>;
  softDelete(ownerId: string, id: string): Promise<boolean>;
  duplicate(ownerId: string, id: string): Promise<PersonalCharacterRecord | null>;
  addHistory(characterId: string, userId: string, eventType: string, description: string, previousData?: Record<string, unknown>, newData?: Record<string, unknown>): Promise<void>;
  listHistory(characterId: string): Promise<CharacterHistoryRecord[]>;
}
