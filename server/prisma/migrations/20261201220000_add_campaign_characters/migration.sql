CREATE TABLE "CampaignCharacter" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "campaignId" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "sourcePersonalCharacterId" TEXT,
  "name" TEXT NOT NULL,
  "characterData" JSONB NOT NULL,
  "rulesVersion" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "CampaignCharacter_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CampaignCharacter_campaignId_idx" ON "CampaignCharacter"("campaignId");
CREATE INDEX "CampaignCharacter_ownerId_idx" ON "CampaignCharacter"("ownerId");
CREATE INDEX "CampaignCharacter_updatedAt_idx" ON "CampaignCharacter"("updatedAt");

ALTER TABLE "CampaignCharacter"
ADD CONSTRAINT "CampaignCharacter_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignCharacter"
ADD CONSTRAINT "CampaignCharacter_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CharacterHistory" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "campaignCharacterId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "previousData" JSONB,
  "newData" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CharacterHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CharacterHistory_campaignCharacterId_idx" ON "CharacterHistory"("campaignCharacterId");
CREATE INDEX "CharacterHistory_createdAt_idx" ON "CharacterHistory"("createdAt");

ALTER TABLE "CharacterHistory"
ADD CONSTRAINT "CharacterHistory_campaignCharacterId_fkey"
FOREIGN KEY ("campaignCharacterId") REFERENCES "CampaignCharacter"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CharacterHistory"
ADD CONSTRAINT "CharacterHistory_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
