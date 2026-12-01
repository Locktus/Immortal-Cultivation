CREATE TABLE "PersonalCharacter" (
    "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "characterData" JSONB NOT NULL,
    "rulesVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "PersonalCharacter_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PersonalCharacter_ownerId_idx" ON "PersonalCharacter"("ownerId");
CREATE INDEX "PersonalCharacter_updatedAt_idx" ON "PersonalCharacter"("updatedAt");

ALTER TABLE "PersonalCharacter"
ADD CONSTRAINT "PersonalCharacter_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
