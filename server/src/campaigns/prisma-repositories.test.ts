import { describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createPrismaCampaignRepositories } from "./prisma-repositories.js";

describe("Prisma campaign member repository", () => {
  it("can remove a GM member while leaving owner protection to the application", async () => {
    const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
    const prisma = { campaignMember: { deleteMany } } as unknown as PrismaClient;
    const repositories = createPrismaCampaignRepositories(prisma);

    await expect(repositories.removeMember("campaign-1", "gm-2")).resolves.toBe(true);
    expect(deleteMany).toHaveBeenCalledWith({ where: { campaignId: "campaign-1", userId: "gm-2" } });
  });
});