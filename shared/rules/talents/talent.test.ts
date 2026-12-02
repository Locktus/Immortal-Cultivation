import { describe, expect, it } from "vitest";
import { TALENT_ROLL_BONUS, TALENT_MULTIPLIER, COMPREHENSION_DISCOUNT, talentFromStep, talentRollBonus, comprehensionDiscount, TALENTS, CULTIVATION_TALENT_INSIGHT_COST, TALENT_INSIGHT_COST_STEPS, CREATION_TALENT_CEILING_STEP, WEAPON_SPECIALTY } from "./talent";

describe("P1.2 canonical Talent", () => {
  it("roll bonus 0/1/2/3/5/8; half-rank +1 no step; cultivation x1/2/4/8/16/32; comprehension -0/1/2/3/5/6 min1", () => {
    expect(TALENT_ROLL_BONUS).toEqual({ Inferior:0, Average:1, Superior:2, Supreme:3, Saint:5, God:8 });
    expect(TALENT_MULTIPLIER).toEqual({ Inferior:1, Average:2, Superior:4, Supreme:8, Saint:16, God:32 });
    expect(COMPREHENSION_DISCOUNT).toEqual({ Inferior:0, Average:1, Superior:2, Supreme:3, Saint:5, God:6 });
    expect(talentRollBonus("Superior", true)).toBe(3);
    expect(talentFromStep(1.5)).toBe("Average"); // C5 floor
    expect(talentFromStep(99)).toBe("God");
  });
  it("8 talents + per-weapon Weapon Specialty; Insight costs; creation ceiling Supreme", () => {
    expect(TALENTS).toHaveLength(8); expect(TALENTS).toContain("martialArt"); expect(TALENTS).toContain("cultivation");
    expect(WEAPON_SPECIALTY).toBe("weaponSpecialty");
    expect(CULTIVATION_TALENT_INSIGHT_COST).toBe(3);
    expect([...TALENT_INSIGHT_COST_STEPS]).toEqual([3,6,12,20,35]);
    expect(comprehensionDiscount(4, 99)).toBe(1);
    expect(CREATION_TALENT_CEILING_STEP).toBe(3); // Supreme; nothing at creation above Supreme
  });
});
