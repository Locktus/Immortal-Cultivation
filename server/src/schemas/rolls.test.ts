import { describe, expect, it } from "vitest";
import {
  CombatClashSchema,
  CoreRollSchema,
  SocketCombatClashSchema,
  SocketCoreRollSchema
} from "./rolls.js";

describe("shared REST and Socket.IO roll schemas", () => {
  it("uses the same Core Roll defaults and bounds for both transports", () => {
    const body = {
      characterId: "00000000-0000-4000-8000-000000000001",
      stat: "strength",
      statRank: 7,
      statOverflow: 2,
      realmBonus: 4,
      talentBonus: 8,
      difficultyNumber: 16,
      visibility: "PUBLIC"
    };
    const rest = CoreRollSchema.parse(body);
    const socket = SocketCoreRollSchema.parse({ ...body, campaignId: "00000000-0000-4000-8000-000000000002" });

    expect(rest).toMatchObject({ rollTypeId: "core-roll", statHalfRank: false, talentHalfRank: false, otherModifier: 0, condition: "NORMAL" });
    expect(socket).toMatchObject({ ...rest, campaignId: "00000000-0000-4000-8000-000000000002" });
    expect(CoreRollSchema.safeParse({ ...body, talentBonus: 4 }).success).toBe(false);
  });

  it("applies the same realm-gap rule to REST and Socket.IO combat requests", () => {
    const side = {
      name: "Cultivator",
      statRank: 3,
      statOverflow: 0,
      realmBonus: 1,
      percentageBonuses: [],
      multipliers: [{ source: "Identity", multiplier: 1 }],
      flatModifier: 0,
      attackSpeedRank: 3,
      damageRank: 3,
      condition: "NORMAL"
    };
    const body = {
      rollTypeId: "combat-clash",
      visibility: "PUBLIC",
      attacker: side,
      defender: { ...side, name: "Opponent" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    };
    const rest = CombatClashSchema.parse(body);
    const socket = SocketCombatClashSchema.parse({ ...body, campaignId: "00000000-0000-4000-8000-000000000002" });

    expect(socket).toMatchObject({ ...rest, campaignId: "00000000-0000-4000-8000-000000000002" });
    expect(CombatClashSchema.safeParse({ ...body, realmAdvantageSide: "ATTACKER" }).success).toBe(false);
  });

  it("accepts Advantage/Pressure source lists on Core Roll and combat sides (C16)", () => {
    const core = CoreRollSchema.parse({
      stat: "strength",
      statRank: 3,
      realmBonus: 1,
      talentBonus: 0,
      difficultyNumber: 12,
      visibility: "PUBLIC",
      condition: "ADVANTAGE",
      advantageSources: ["superior position"],
      pressureSources: ["injury"]
    });
    expect(core.advantageSources).toEqual(["superior position"]);
    expect(core.pressureSources).toEqual(["injury"]);

    const side = {
      name: "Cultivator",
      statRank: 3,
      realmBonus: 1,
      percentageBonuses: [],
      multipliers: [{ source: "Identity", multiplier: 1 }],
      flatModifier: 0,
      attackSpeedRank: 3,
      damageRank: 3,
      condition: "NORMAL"
    };
    const combat = CombatClashSchema.parse({
      rollTypeId: "combat-clash",
      visibility: "PUBLIC",
      attacker: { ...side, advantageSources: ["duty"], pressureSources: ["fear"] },
      defender: side,
      realmAdvantageSide: "NONE",
      realmGap: 0
    });
    expect(combat.attacker.advantageSources).toEqual(["duty"]);
    expect(combat.attacker.pressureSources).toEqual(["fear"]);
    expect(combat.defender.advantageSources).toEqual([]); // defaults
  });
});