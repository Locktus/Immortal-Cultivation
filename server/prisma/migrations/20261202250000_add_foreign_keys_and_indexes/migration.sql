-- C25 / P0.20: add missing foreign keys, explicit onDelete policy, and indexes.
-- No data model changes to existing columns; safe ordering with cleanup for nullable references.

-- Defensive cleanup for nullable references before adding FKs (no-op on clean data).
UPDATE "CampaignCharacter" SET "sourcePersonalCharacterId" = NULL
  WHERE "sourcePersonalCharacterId" IS NOT NULL
    AND "sourcePersonalCharacterId" NOT IN (SELECT "id" FROM "PersonalCharacter");
UPDATE "Activity" SET "characterId" = NULL
  WHERE "characterId" IS NOT NULL
    AND "characterId" NOT IN (SELECT "id" FROM "CampaignCharacter");

-- Campaign.ownerId -> User.id : explicit FK. Owner must remain a GM; prevent deleting an owning user.
-- (App-level rules already keep the owner a GM and cannot remove the owner.)
ALTER TABLE "Campaign"
  ADD CONSTRAINT "Campaign_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CampaignInvitation.createdById -> User.id : explicit FK. Invitations are not critical; cascade.
ALTER TABLE "CampaignInvitation"
  ADD CONSTRAINT "CampaignInvitation_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CampaignCharacter.sourcePersonalCharacterId -> PersonalCharacter.id : retain source reference; never delete copies.
ALTER TABLE "CampaignCharacter"
  ADD CONSTRAINT "CampaignCharacter_sourcePersonalCharacterId_fkey"
  FOREIGN KEY ("sourcePersonalCharacterId") REFERENCES "PersonalCharacter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Activity.characterId -> CampaignCharacter.id : explicit FK; clear reference, don't delete activity.
ALTER TABLE "Activity"
  ADD CONSTRAINT "Activity_characterId_fkey"
  FOREIGN KEY ("characterId") REFERENCES "CampaignCharacter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Indexes for the new FKs and keyset activity ordering (C8/C25).
CREATE INDEX "Campaign_ownerId_idx" ON "Campaign"("ownerId");
CREATE INDEX "CampaignInvitation_createdById_idx" ON "CampaignInvitation"("createdById");
CREATE INDEX "CampaignCharacter_sourcePersonalCharacterId_idx" ON "CampaignCharacter"("sourcePersonalCharacterId");
CREATE INDEX "Activity_characterId_idx" ON "Activity"("characterId");
CREATE INDEX "Activity_campaignId_createdAt_id_idx" ON "Activity"("campaignId", "createdAt" DESC, "id" DESC);
