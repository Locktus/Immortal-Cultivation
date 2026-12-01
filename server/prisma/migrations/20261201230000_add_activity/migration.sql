CREATE TYPE "ActivityType" AS ENUM ('CHAT', 'ROLL');
CREATE TYPE "ActivityVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

CREATE TABLE "Activity" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "campaignId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "characterId" TEXT,
  "type" "ActivityType" NOT NULL,
  "visibility" "ActivityVisibility" NOT NULL,
  "content" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Activity_campaignId_idx" ON "Activity"("campaignId");
CREATE INDEX "Activity_createdAt_idx" ON "Activity"("createdAt");

ALTER TABLE "Activity"
ADD CONSTRAINT "Activity_campaignId_fkey"
FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Activity"
ADD CONSTRAINT "Activity_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
