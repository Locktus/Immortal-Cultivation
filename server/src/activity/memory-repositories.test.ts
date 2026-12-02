import { describe, expect, it } from "vitest";
import { decodeActivityCursor, encodeActivityCursor } from "./cursors.js";
import { MemoryActivityRepositories } from "./memory-repositories.js";

describe("activity keyset pagination", () => {
  it("filters before limiting and continues by the timestamp/id cursor", async () => {
    const repositories = new MemoryActivityRepositories();
    await repositories.createChat("campaign-1", "user-1", "Player", "Chat entry");
    const roll = await repositories.createRoll("campaign-1", "user-1", "Player", null, "PUBLIC", { total: 14 });

    const rollPage = await repositories.listRollCampaign("campaign-1", "user-1", false, 1, undefined, "ROLL");
    expect(rollPage).toHaveLength(1);
    expect(rollPage[0].id).toBe(roll.id);

    const firstPage = await repositories.listRollCampaign("campaign-1", "user-1", false, 1);
    expect(firstPage).toHaveLength(2);
    const first = firstPage[0];
    const token = encodeActivityCursor(first);
    const cursor = decodeActivityCursor(token);
    expect(cursor).toEqual({ id: first.id, createdAt: first.createdAt });

    const nextPage = await repositories.listRollCampaign("campaign-1", "user-1", false, 1, cursor ?? undefined);
    expect(nextPage).toHaveLength(1);
    expect(nextPage[0].id).not.toBe(first.id);
  });

  it("returns private records only to their author or a GM", async () => {
    const repositories = new MemoryActivityRepositories();
    const roll = await repositories.createRoll("campaign-1", "author", "Author", null, "PRIVATE", { total: 14 });

    expect(await repositories.listRollCampaign("campaign-1", "other", false, 10, undefined, "ROLL")).toHaveLength(0);
    expect((await repositories.listRollCampaign("campaign-1", "other", true, 10, undefined, "ROLL"))[0].id).toBe(roll.id);
    expect((await repositories.listRollCampaign("campaign-1", "author", false, 10, undefined, "ROLL"))[0].id).toBe(roll.id);
  });
});