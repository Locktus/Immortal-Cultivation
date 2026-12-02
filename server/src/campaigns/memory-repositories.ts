import { randomUUID } from "node:crypto";
import type { CampaignMemberRecord, CampaignRepositories, CampaignRecord, CampaignInvitationRecord, CampaignRole } from "./types.js";

export class MemoryCampaignRepositories implements CampaignRepositories {
  private campaigns = new Map<string, CampaignRecord>();
  private members = new Map<string, CampaignMemberRecord[]>();
  private invitations = new Map<string, CampaignInvitationRecord>();

  async create(ownerId: string, input: { name: string; description: string; allowPlayerPrivateRolls?: boolean }) {
    const now = new Date();
    const campaign: CampaignRecord = {
      id: randomUUID(), name: input.name, description: input.description, gmNotes: "",
      ownerId, allowPlayerPrivateRolls: input.allowPlayerPrivateRolls ?? false, archivedAt: null, createdAt: now, updatedAt: now
    };
    this.campaigns.set(campaign.id, campaign);
    this.members.set(campaign.id, [{ id: randomUUID(), campaignId: campaign.id, userId: ownerId, role: "GM", joinedAt: now }]);
    return campaign;
  }
  async list(userId: string) {
    return [...this.campaigns.values()].filter((campaign) =>
      !campaign.archivedAt && this.members.get(campaign.id)?.some((member) => member.userId === userId)
    );
  }
  async findById(campaignId: string) { return this.campaigns.get(campaignId) ?? null; }
  async update(campaignId: string, input: { name?: string; description?: string; gmNotes?: string; allowPlayerPrivateRolls?: boolean }) {
    const existing = this.campaigns.get(campaignId);
    if (!existing) return null;
    const updated = { ...existing, ...input, updatedAt: new Date() };
    this.campaigns.set(campaignId, updated);
    return updated;
  }
  async archive(campaignId: string) {
    const existing = this.campaigns.get(campaignId);
    if (!existing) return false;
    this.campaigns.set(campaignId, { ...existing, archivedAt: new Date(), updatedAt: new Date() });
    return true;
  }
  async getMember(campaignId: string, userId: string) {
    return this.members.get(campaignId)?.find((member) => member.userId === userId) ?? null;
  }
  async listMembers(campaignId: string) { return this.members.get(campaignId) ?? []; }
  async removeMember(campaignId: string, userId: string) {
    const existing = this.members.get(campaignId) ?? [];
    const found = existing.find((member) => member.userId === userId);
    if (!found) return false;
    this.members.set(campaignId, existing.filter((member) => member.userId !== userId));
    return true;
  }
  async changeRole(campaignId: string, userId: string, role: CampaignRole) {
    const existing = this.members.get(campaignId) ?? [];
    const member = existing.find((item) => item.userId === userId);
    if (!member) return null;
    const updated = { ...member, role };
    this.members.set(campaignId, existing.map((item) => item.userId === userId ? updated : item));
    return updated;
  }
  async createInvitation(campaignId: string, createdById: string, codeHash: string, input: { expiresAt: Date | null; maxUses: number | null }) {
    const invitation: CampaignInvitationRecord = {
      id: randomUUID(), campaignId, codeHash, createdById, expiresAt: input.expiresAt,
      revokedAt: null, maxUses: input.maxUses, useCount: 0, createdAt: new Date()
    };
    this.invitations.set(codeHash, invitation);
    return invitation;
  }
  async findInvitationByHash(codeHash: string) { return this.invitations.get(codeHash) ?? null; }
  async findInvitationById(invitationId: string) {
    return [...this.invitations.values()].find((invitation) => invitation.id === invitationId) ?? null;
  }
  async revokeInvitation(invitationId: string) {
    const entry = [...this.invitations.values()].find((invitation) => invitation.id === invitationId);
    if (!entry) return false;
    this.invitations.set(entry.codeHash, { ...entry, revokedAt: new Date() });
    return true;
  }
  async joinByInvitation(campaignId: string, userId: string) {
    const existing = this.members.get(campaignId) ?? [];
    if (existing.some((member) => member.userId === userId)) return false;
    existing.push({ id: randomUUID(), campaignId, userId, role: "PLAYER", joinedAt: new Date() });
    this.members.set(campaignId, existing);
    return true;
  }
  async incrementInvitationUse(invitationId: string) {
    const entry = [...this.invitations.values()].find((invitation) => invitation.id === invitationId);
    if (entry) this.invitations.set(entry.codeHash, { ...entry, useCount: entry.useCount + 1 });
  }
}
