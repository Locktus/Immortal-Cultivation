ALTER TABLE "CharacterHistory"
ALTER COLUMN "campaignCharacterId" DROP NOT NULL;

ALTER TABLE "CharacterHistory"
ADD COLUMN "personalCharacterId" TEXT;

ALTER TABLE "CharacterHistory"
ADD CONSTRAINT "CharacterHistory_personalCharacterId_fkey"
FOREIGN KEY ("personalCharacterId") REFERENCES "PersonalCharacter"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CharacterHistory"
ADD CONSTRAINT "CharacterHistory_exactly_one_character_check"
CHECK (("campaignCharacterId" IS NULL) <> ("personalCharacterId" IS NULL));

CREATE INDEX "CharacterHistory_campaignCharacterId_createdAt_idx"
ON "CharacterHistory"("campaignCharacterId", "createdAt");

CREATE INDEX "CharacterHistory_personalCharacterId_createdAt_idx"
ON "CharacterHistory"("personalCharacterId", "createdAt");