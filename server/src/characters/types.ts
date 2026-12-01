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

export interface CharacterRepositories {
  list(ownerId: string): Promise<PersonalCharacterRecord[]>;
  findById(ownerId: string, id: string): Promise<PersonalCharacterRecord | null>;
  create(ownerId: string, input: { name: string; characterData: Record<string, unknown>; rulesVersion?: string }): Promise<PersonalCharacterRecord>;
  update(ownerId: string, id: string, input: { name?: string; characterData?: Record<string, unknown>; rulesVersion?: string }): Promise<PersonalCharacterRecord | null>;
  softDelete(ownerId: string, id: string): Promise<boolean>;
  duplicate(ownerId: string, id: string): Promise<PersonalCharacterRecord | null>;
}
