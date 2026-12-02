export type CampaignRole = "GM" | "PLAYER";

export interface CampaignRecord {
  id: string;
  name: string;
  description: string;
  gmNotes?: string;
  ownerId: string;
  allowPlayerPrivateRolls: boolean;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampaignMemberRecord {
  id: string;
  campaignId: string;
  userId: string;
  role: CampaignRole;
  joinedAt: Date;
  username?: string;
}

export interface CampaignInvitationRecord {
  id: string;
  campaignId: string;
  codeHash: string;
  createdById: string;
  expiresAt: Date | null;
  revokedAt: Date | null;
  maxUses: number | null;
  useCount: number;
  createdAt: Date;
}

export interface CampaignRepositories {
  create(ownerId: string, input: { name: string; description: string; allowPlayerPrivateRolls?: boolean }): Promise<CampaignRecord>;
  list(userId: string): Promise<CampaignRecord[]>;
  findById(campaignId: string): Promise<CampaignRecord | null>;
  update(campaignId: string, input: { name?: string; description?: string; gmNotes?: string; allowPlayerPrivateRolls?: boolean }): Promise<CampaignRecord | null>;
  archive(campaignId: string): Promise<boolean>;
  getMember(campaignId: string, userId: string): Promise<CampaignMemberRecord | null>;
  listMembers(campaignId: string): Promise<CampaignMemberRecord[]>;
  removeMember(campaignId: string, userId: string): Promise<boolean>;
  changeRole(campaignId: string, userId: string, role: CampaignRole): Promise<CampaignMemberRecord | null>;
  createInvitation(campaignId: string, createdById: string, codeHash: string, input: { expiresAt: Date | null; maxUses: number | null }): Promise<CampaignInvitationRecord>;
  findInvitationByHash(codeHash: string): Promise<CampaignInvitationRecord | null>;
  findInvitationById(invitationId: string): Promise<CampaignInvitationRecord | null>;
  revokeInvitation(invitationId: string): Promise<boolean>;
  joinByInvitation(campaignId: string, userId: string): Promise<boolean>;
  incrementInvitationUse(invitationId: string): Promise<void>;
}
