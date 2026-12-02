import { describe, expect, it } from "vitest";
import { REALMS, STAGES, REALM_BONUS, REALM_LIFESPAN, GOLDEN_CORE_MULTIPLIER, QI_PILLARS, STAGE_XP, bodyRealmBonus, BODY_STAGES, BODY_STAGE_MATCH, realmResetStatDelta, REALM_HOURS_PER_DAY, REALM_SLEEP } from "./realms";

describe("P1.3 canonical realm model", () => {
  it("7 realms x 4 stages; Realm Bonus +1..+28", () => {
    expect(REALMS).toHaveLength(7); expect(STAGES).toEqual(["Lower","Middle","Upper","Peak"]);
    expect(REALM_BONUS["Qi Gathering"]).toEqual([1,2,3,4]);
    expect(REALM_BONUS["Ascension"]).toEqual([25,26,27,28]);
  });
  it("lifespan/hours/sleep/golden core/pillars", () => {
    expect(REALM_LIFESPAN["Qi Gathering"]).toBe(100); expect(REALM_LIFESPAN["Ascension"]).toBe(10000);
    expect(GOLDEN_CORE_MULTIPLIER).toEqual({ Lower:1.25, Middle:1.5, Upper:1.75, Peak:2.0 });
    expect(QI_PILLARS.Peak).toBe(10);
    expect(REALM_HOURS_PER_DAY["Qi Gathering"]).toBe(16); expect(REALM_SLEEP["Nascent Soul"]).toBe("None");
  });
  it("stage XP table + major breakthrough reset -1", () => {
    expect(STAGE_XP["Qi Gathering"]).toEqual([180,1124,2875,5982]);
    expect(STAGE_XP["Ascension"].Peak ?? STAGE_XP["Ascension"][3]).toBe(4391613252);
    expect(realmResetStatDelta()).toBe(-1);
  });
  it("body-ladder match; spirit vs body separate; 7 body stages", () => {
    expect(BODY_STAGES).toHaveLength(7);
    expect(BODY_STAGE_MATCH["Mortal Flesh"]).toBe("Qi Gathering"); expect(BODY_STAGE_MATCH["Golden Body"]).toBe("Ascension");
    expect(bodyRealmBonus("Mortal Flesh","Lower")).toBe(1); expect(bodyRealmBonus("Golden Body","Peak")).toBe(28);
  });
});
