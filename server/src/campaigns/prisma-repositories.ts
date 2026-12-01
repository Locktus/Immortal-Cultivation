import { PrismaClient, CampaignRole as PrismaCampaignRole } from "@prisma/client";
import type { CampaignRepositories, CampaignRole } from "./types.js";

export function createPrismaCampaignRepositories(prisma: PrismaClient): CampaignRepositories {
  return {
    create: (ownerId, input) => prisma.$transaction(async (tx) => {
      const campaign = await tx.campaign.create({ data: { ...input, ownerId } });
      await tx.campaignMember.create({ data: { campaignId: campaign.id, userId: ownerId, role: "GM" } });
      return campaign;
    }),
    list: async (userId) => prisma.campaign.findMany({
      where: { archivedAt: null, members: { some: { userId } } },
      orderBy: { updatedAt: "desc" }
    }),
    findById: (campaignId) => prisma.campaign.findUnique({ where: { id: campaignId } }),
    update: (campaignId, input) => prisma.campaign.update({ where: { id: campaignId }, data: input }).catch(() => null),
    archive: async (campaignId) => {
      const result = await prisma.campaign.updateMany({ where: { id: campaignId, archivedAt: null }, data: { archivedAt: new Date() } });
      return result.count === 1;
    },
    getMember: (campaignId, userId) => prisma.campaignMember.findUnique({ where: { campaignId_userId: { campaignId, userId } } }),
    listMembers: async (campaignId) => {
      const members = await prisma.campaignMember.findMany({ where: { campaignId }, include: { user: { select: { username: true } } }, orderBy: { joinedAt: "asc" } });
      return members.map((member) => ({ ...member, username: member.user.username }));
    },
    removeMember: async (campaignId, userId) => {
      const result = await prisma.campaignMember.deleteMany({ where: { campaignId, userId, role: "PLAYER" } });
      return result.count === 1;
    },
    changeRole: async (campaignId, userId, role) => prisma.campaignMember.update({
      where: { campaignId_userId: { campaignId, userId } },
      data: { role: role as PrismaCampaignRole }
    }).catch(() => null),
    createInvitation: (campaignId, createdById, codeHash, input) =>
      prisma.campaignInvitation.create({ data: { campaignId, createdById, codeHash, ...input } }),
    findInvitationByHash: (codeHash) => prisma.campaignInvitation.findUnique({ where: { codeHash } }),
    findInvitationById: (invitationId) => prisma.campaignInvitation.findUnique({ where: { id: invitationId } }),
    revokeInvitation: async (invitationId) => {
      const result = await prisma.campaignInvitation.updateMany({ where: { id: invitationId, revokedAt: null }, data: { revokedAt: new Date() } });
      return result.count === 1;
    },
    joinByInvitation: async (campaignId, userId) => {
      const result = await prisma.campaignMember.createMany({ data: { campaignId, userId, role: "PLAYER" }, skipDuplicates: true });
      return result.count === 1;
    },
    incrementInvitationUse: async (invitationId) => {
      await prisma.campaignInvitation.update({ where: { id: invitationId }, data: { useCount: { increment: 1 } } });
    }
  };
}
