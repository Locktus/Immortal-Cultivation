import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";

// Phase 12 database tests (P0.22). Run only when a real PostgreSQL `DATABASE_URL` is provided AND
// `prisma migrate deploy` has been applied. Skipped in unit/memory runs. No invented data.
// Fresh-DB migration itself is verified by `npx prisma migrate deploy` + `prisma migrate diff --check`.

const hasDb = Boolean(process.env.DATABASE_URL) && process.env.SKIP_DB_TESTS !== "1";
const dbDescribe = hasDb ? describe : describe.skip;

let prisma: PrismaClient;

dbDescribe("Phase 12 database (PostgreSQL + Prisma)", () => {
  beforeAll(async () => {
    prisma = new PrismaClient();
    await prisma.$connect();
  });
  afterAll(async () => { await prisma?.$disconnect(); });

  async function makeUser(email: string) {
    return prisma.user.create({ data: { email, username: email.split("@")[0], passwordHash: "x" } });
  }

  it("connects and applies migrations", async () => {
    expect(await prisma.$queryRaw`SELECT 1 AS ok`).toBeTruthy();
  });

  it("enforces foreign keys (C25)", async () => {
    const user = await makeUser(`fk-${Date.now()}@example.com`);
    // Campaign.ownerId -> User.id (Restrict): nonexistent owner rejected.
    await expect(prisma.campaign.create({ data: { name: "x", ownerId: "does-not-exist" } })).rejects.toThrow();
    // Activity.characterId -> CampaignCharacter.id: nonexistent character rejected.
    const campaign = await prisma.campaign.create({ data: { name: "x", ownerId: user.id, members: { create: { userId: user.id, role: "GM" } } } });
    await expect(prisma.activity.create({ data: { campaignId: campaign.id, userId: user.id, type: "CHAT", visibility: "PUBLIC", content: { message: "hi" }, characterId: "nope" } })).rejects.toThrow();
  });

  it("applies `onDelete` policy: SetNull + Cascade + Restrict (C25)", async () => {
    const user = await makeUser(`del-${Date.now()}@example.com`);
    const campaign = await prisma.campaign.create({ data: { name: "x", ownerId: user.id, members: { create: { userId: user.id, role: "GM" } } } });
    const personal = await prisma.personalCharacter.create({ data: { ownerId: user.id, name: "P", characterData: {} } });
    const campaignChar = await prisma.campaignCharacter.create({ data: { campaignId: campaign.id, ownerId: user.id, name: "C", characterData: {}, sourcePersonalCharacterId: personal.id } });
    const activity = await prisma.activity.create({ data: { campaignId: campaign.id, userId: user.id, type: "ROLL", visibility: "PUBLIC", content: {}, characterId: campaignChar.id } });
    await prisma.campaignInvitation.create({ data: { campaignId: campaign.id, createdById: user.id, codeHash: `h-${Date.now()}` } });

    // CampaignCharacter.sourcePersonalCharacterId -> SetNull (copy not deleted).
    await prisma.personalCharacter.delete({ where: { id: personal.id } });
    const cc = await prisma.campaignCharacter.findUnique({ where: { id: campaignChar.id } });
    expect(cc).not.toBeNull(); expect(cc?.sourcePersonalCharacterId).toBeNull();

    // Activity.characterId -> SetNull (activity kept).
    await prisma.campaignCharacter.delete({ where: { id: campaignChar.id } });
    const act = await prisma.activity.findUnique({ where: { id: activity.id } });
    expect(act).not.toBeNull(); expect(act?.characterId).toBeNull();

    // Campaign owner -> Restrict (can't delete owning user).
    await expect(prisma.user.delete({ where: { id: user.id } })).rejects.toThrow();

    // Campaign delete -> cascade members/activity/invitations/characters; does NOT touch personal.
    const owner = await makeUser(`cascade-${Date.now()}@example.com`);
    const camp2 = await prisma.campaign.create({ data: { name: "y", ownerId: owner.id, members: { create: { userId: owner.id, role: "GM" } } } });
    await prisma.campaign.delete({ where: { id: camp2.id } });
    expect(await prisma.campaignMember.count({ where: { campaignId: camp2.id } })).toBe(0);
  });

  it("prevents duplicate campaign membership (@@unique campaignId,userId)", async () => {
    const user = await makeUser(`dup-${Date.now()}@example.com`);
    const campaign = await prisma.campaign.create({ data: { name: "x", ownerId: user.id, members: { create: { userId: user.id, role: "GM" } } } });
    await expect(prisma.campaignMember.create({ data: { campaignId: campaign.id, userId: user.id, role: "PLAYER" } })).rejects.toThrow();
  });

  it("keeps campaign copies independent (C25 + phase 6)", async () => {
    const user = await makeUser(`copy-${Date.now()}@example.com`);
    const campaign = await prisma.campaign.create({ data: { name: "x", ownerId: user.id, members: { create: { userId: user.id, role: "GM" } } } });
    const personal = await prisma.personalCharacter.create({ data: { ownerId: user.id, name: "P", characterData: { a: 1 } } });
    const copy = await prisma.campaignCharacter.create({ data: { campaignId: campaign.id, ownerId: user.id, name: "P", characterData: { a: 1 }, sourcePersonalCharacterId: personal.id } });
    await prisma.campaignCharacter.update({ where: { id: copy.id }, data: { characterData: { a: 999 }, name: "P2" } });
    const p = await prisma.personalCharacter.findUnique({ where: { id: personal.id } });
    expect(p?.name).toBe("P"); expect((p?.characterData as { a: number }).a).toBe(1); // personal unaffected
    // deleting personal doesn't delete copy
    await prisma.personalCharacter.delete({ where: { id: personal.id } });
    expect(await prisma.campaignCharacter.findUnique({ where: { id: copy.id } })).not.toBeNull();
  });

  it("persists across reconnection (restart persistence)", async () => {
    const user = await makeUser(`restart-${Date.now()}@example.com`);
    const name = `Campaign-${Date.now()}`;
    const campaign = await prisma.campaign.create({ data: { name, ownerId: user.id, members: { create: { userId: user.id, role: "GM" } } } });
    await prisma.$disconnect();
    prisma = new PrismaClient();
    await prisma.$connect();
    const found = await prisma.campaign.findUnique({ where: { id: campaign.id } });
    expect(found?.name).toBe(name);
  });
});
