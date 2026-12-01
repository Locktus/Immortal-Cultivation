CREATE TYPE "CampaignRole" AS ENUM ('GM', 'PLAYER');

CREATE TABLE "Campaign" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "ownerId" TEXT NOT NULL,
  "allowPlayerPrivateRolls" BOOLEAN NOT NULL DEFAULT false,
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CampaignMember" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "campaignId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "CampaignRole" NOT NULL,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CampaignMember_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignMember_campaignId_userId_key" ON "CampaignMember"("campaignId", "userId");
CREATE INDEX "CampaignMember_userId_idx" ON "CampaignMember"("userId");

CREATE TABLE "CampaignInvitation" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "campaignId" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "createdById" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "maxUses" INTEGER,
  "useCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CampaignInvitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CampaignInvitation_codeHash_key" ON "CampaignInvitation"("codeHash");
CREATE INDEX "CampaignInvitation_campaignId_idx" ON "CampaignInvitation"("campaignId");
CREATE INDEX "CampaignInvitation_expiresAt_idx" ON "CampaignInvitation"("expiresAt");

ALTER TABLE "CampaignMember"
ADD CONSTRAINT "CampaignMember_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignMember"
ADD CONSTRAINT "CampaignMember_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignInvitation"
ADD CONSTRAINT "CampaignInvitation_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
