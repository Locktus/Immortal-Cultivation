import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  CHARACTER_CREATION_STATUSES,
  isCharacterCreationStatus
} from "@immortal-cultivation/shared";
import { CombatClashSchema, CoreRollSchema, SocketCombatClashSchema, SocketCoreRollSchema } from "../schemas/rolls.js";
import { resolvePowerLevelOutcome, resolveRollCondition, resolveContestedCoreRoll } from "./dice.js";
import { MemoryCampaignRepositories } from "../campaigns/memory-repositories.js";
import { MemoryActivityRepositories } from "../activity/memory-repositories.js";
import { MemoryCampaignCharacterRepositories } from "../campaign-characters/memory-repositories.js";
import { decodeActivityCursor, encodeActivityCursor, isOlderActivity } from "../activity/cursors.js";

// P0.22 regression sweep across Phase 0 correctness fixes C1â€“C25 (no invented mechanics).

describe("P0.22 Phase 0 regression sweep", () => {
  it("C1/C3: talent roll bonus 0/1/2/3/5/8 cap 8; docs aligned", () => {
    const body = { stat: "strength", statRank: 3, realmBonus: 1, talentBonus: 8, difficultyNumber: 12, visibility: "PUBLIC" };
    expect(CoreRollSchema.safeParse(body).success).toBe(true);
    expect(CoreRollSchema.safeParse({ ...body, talentBonus: 9 }).success).toBe(false);
    expect(CoreRollSchema.safeParse({ ...body, talentBonus: 4 }).success).toBe(false);
    expect(CoreRollSchema.parse(body).talentHalfRank).toBe(false);
  });

  it("C4: Overflow separate; PL capped at Rank 7", () => {
    const r = CoreRollSchema.parse({ stat: "strength", statRank: 7, statOverflow: 3, realmBonus: 1, talentBonus: 0, difficultyNumber: 12, visibility: "PUBLIC" });
    expect(r.statRank).toBe(7); expect(r.statOverflow).toBe(3);
    expect(CoreRollSchema.safeParse({ stat: "strength", statRank: 8, realmBonus: 1, talentBonus: 0, difficultyNumber: 12, visibility: "PUBLIC" }).success).toBe(false);
    const side = { name: "x", statRank: 9, statOverflow: 0, realmBonus: 1, percentageBonuses: [], multipliers: [{ source: "i", multiplier: 1 }], flatModifier: 0, attackSpeedRank: 3, damageRank: 3, condition: "NORMAL" as const };
    // Combat side rank max 7 in schema; PL base uses min(7,statRank).
    expect(CombatClashSchema.safeParse({ rollTypeId: "combat-clash", visibility: "PUBLIC", attacker: { ...side, statRank: 7 }, defender: { ...side, name: "y", statRank: 7 }, realmAdvantageSide: "NONE", realmGap: 0 }).success).toBe(true);
  });

  it("C5: talent half-rank", () => {
    expect(CoreRollSchema.parse({ stat: "willpower", statRank: 3, realmBonus: 1, talentBonus: 2, talentHalfRank: true, difficultyNumber: 12, visibility: "PUBLIC" }).talentHalfRank).toBe(true);
  });

  it("C12: shared REST+socket schemas; defaults; `campaignId` only socket", () => {
    const body = { stat: "agility", statRank: 2, realmBonus: 1, talentBonus: 0, difficultyNumber: 12, visibility: "PUBLIC" };
    expect(CoreRollSchema.parse(body).rollTypeId).toBe("core-roll");
    expect(SocketCoreRollSchema.parse({ ...body, campaignId: randomUUID() }).campaignId).toBeTruthy();
    expect(CoreRollSchema.safeParse({ ...body, campaignId: randomUUID() }).success).toBe(true); // extra stripped on REST
    const side = { name: "x", statRank: 3, realmBonus: 1, percentageBonuses: [], multipliers: [], flatModifier: 0, attackSpeedRank: 3, damageRank: 3, condition: "NORMAL" as const };
    const combat = { rollTypeId: "combat-clash" as const, visibility: "PUBLIC" as const, attacker: side, defender: { ...side, name: "y" }, realmAdvantageSide: "NONE" as const, realmGap: 0 };
    expect(SocketCombatClashSchema.parse({ ...combat, campaignId: randomUUID() }).campaignId).toBeTruthy();
    expect(CombatClashSchema.parse(combat).realmGap).toBe(0);
  });

  it("C14: contested + Power Level ties; margin guard", () => {
    expect(resolveContestedCoreRoll(16, 16, 5, 5)).toMatchObject({ winner: "DEFENDER", tieBreak: "DEFENDER_SAME_REALM" });
    expect(resolveContestedCoreRoll(16, 16, 6, 5)).toMatchObject({ winner: "ATTACKER", tieBreak: "HIGHER_REALM" });
    expect(resolvePowerLevelOutcome(20, 20)).toMatchObject({ winner: "DRAW", complication: true });
    expect(resolvePowerLevelOutcome(20, 0)).toMatchObject({ severity: "UNRESOLVED", requiresGmRuling: true, marginPercent: null });
  });

  it("C16: Advantage + Pressure cancel; sources recorded", () => {
    expect(resolveRollCondition({ condition: "ADVANTAGE", pressureSources: ["x"] }).condition).toBe("NORMAL");
    expect(resolveRollCondition({ advantageSources: ["a", "b"] }).condition).toBe("ADVANTAGE");
    expect(resolveRollCondition({ condition: "PRESSURE", advantageSources: ["a"] }).cancelled).toBe(true);
  });

  it("C22: canonical `CharacterCreationStatus` incl. COMPLETE + PENDING_RULE_APPROVAL", () => {
    expect(CHARACTER_CREATION_STATUSES).toContain("COMPLETE");
    expect(CHARACTER_CREATION_STATUSES).toContain("PENDING_RULE_APPROVAL");
    expect(isCharacterCreationStatus("COMPLETE")).toBe(true);
    expect(isCharacterCreationStatus("DONE")).toBe(false);
  });

  it("C6: removeMember removes any role (not just PLAYER)", async () => {
    const campaigns = new MemoryCampaignRepositories();
    const campaign = await campaigns.create("owner", { name: "C", description: "" });
    await campaigns.joinByInvitation(campaign.id, "gm2");
    await campaigns.changeRole(campaign.id, "gm2", "GM");
    expect(await campaigns.removeMember(campaign.id, "gm2")).toBe(true);
    expect(await campaigns.getMember(campaign.id, "gm2")).toBeNull();
  });

  it("C8: keyset cursor `isOlderActivity` + `encode/decodeActivityCursor`", () => {
    const a = { id: "a", createdAt: new Date(1000) };
    const b = { id: "b", createdAt: new Date(1000) };
    const c = { id: "c", createdAt: new Date(500) };
    expect(isOlderActivity(c, { id: "a", createdAt: new Date(1000) })).toBe(true); // older time
    expect(isOlderActivity(b, { id: "a", createdAt: new Date(1000) })).toBe(false); // same time, id 'b' not < 'a'
    expect(isOlderActivity(a, { id: "b", createdAt: new Date(1000) })).toBe(true); // same time, id 'a' < 'b'
    const token = encodeActivityCursor({ id: "x", createdAt: new Date(2000) });
    expect(decodeActivityCursor(token)).toMatchObject({ id: "x" });
    expect(decodeActivityCursor("not-base64")).toBeNull();
  });

  it("C9: campaign history preserves userId + snapshots", async () => {
    const repo = new MemoryCampaignCharacterRepositories();
    const ch = await repo.create(randomUUID(), "u", { name: "n", characterData: {} });
    await repo.addHistory(ch.id, "actor", "UPDATED", "d", { a: 1 }, { a: 2 });
    const h = await repo.listHistory(ch.id);
    expect(h[h.length - 1]).toMatchObject({ userId: "actor", eventType: "UPDATED", previousData: { a: 1 }, newData: { a: 2 } });
  });

  it("C7/C8/C9 activity visibility + paging basics", async () => {
    const acts = new MemoryActivityRepositories();
    const camp = randomUUID();
    await acts.createChat(camp, "u1", "U1", "hi");
    await acts.createRoll(camp, "u1", "U1", null, "PRIVATE", { x: 1 });
    const gm = await acts.listRollCampaign(camp, "gm", true, 50);
    const player = await acts.listRollCampaign(camp, "u2", false, 50);
    expect(gm.length).toBeGreaterThanOrEqual(player.length);
    expect(player.some((r) => r.visibility === "PRIVATE" && r.userId !== "u2")).toBe(false);
  });
});
