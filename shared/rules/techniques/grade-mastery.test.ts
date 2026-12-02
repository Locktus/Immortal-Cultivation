import { describe, expect, it } from "vitest";
import { GRADES, TECHNIQUE_GRADE, SPELL_RANKS, SPELL_CASTING_TYPES, MASTERY_RANKS, MASTERY_SE, MASTERY_CULTIVATION, MASTERY_LEARNING_DN, MASTERY_INSIGHT_COST, masterySeCost, GRANDMASTER_REQUIRES_SELF_AUTHORSHIP, MARTIAL_TIERS } from "./grade-mastery";

describe("P1.4 canonical grade + mastery", () => {
  it("5 grades; technique grade table; martial tiers; spell ranks 1..7 + casting", () => {
    expect(GRADES).toEqual(["Mortal","Spirit","Earth","Heaven","Saint"]); expect(MARTIAL_TIERS).toBe(GRADES);
    expect(TECHNIQUE_GRADE.Mortal.insightToLearn).toBe(1); expect(TECHNIQUE_GRADE.Saint.insightToLearn).toBe(12);
    expect([...SPELL_RANKS]).toEqual([1,2,3,4,5,6,7]); expect(SPELL_CASTING_TYPES).toContain("Instant cast");
  });
  it("mastery track; SE reduction from base; cultivation DCR; learning DN; insight; Grandmaster", () => {
    expect(MASTERY_RANKS).toEqual(["Untrained","Basic","Proficient","Expert","Master","Grandmaster"]);
    expect(MASTERY_SE.Master).toBe(0.5); expect(masterySeCost(10, "Proficient")).toBe(8);
    expect(MASTERY_CULTIVATION.Master).toBe(2.0); expect(MASTERY_CULTIVATION.Basic).toBe(1.1);
    expect(MASTERY_LEARNING_DN["Master->Grandmaster"]).toBe(24); expect([...MASTERY_INSIGHT_COST]).toEqual([1,2,4,7,12]);
    expect(GRANDMASTER_REQUIRES_SELF_AUTHORSHIP).toBe(true);
  });
});
