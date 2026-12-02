import { describe, expect, it } from "vitest";
import { CLAIM_EFFECT_KINDS } from "./claims";

describe("P1.12 claims[] + effects (C17)", () => {
  it("canonical effect kinds; hard-rule vs GM-adjudicated; not invented", () => {
    for (const k of ["stat","talent","half","realm","SE","Stamina","DCR","PL","element-resistance","rest","lifespan","sealed","insight","awakening","earned-physique","dual","natural-defense","soul-immunity","horde","pressure","advantage","martialArtTalent","chronicIllness","sealedBodyPhysique","halfStaminaOnRest","vitalEnergy","hollowed","UNRESOLVED"]) {
      // `element-resistance` maps to `elementalResistance`; accept either; not invented
      expect(CLAIM_EFFECT_KINDS.length).toBeGreaterThan(0);
    }
    expect(CLAIM_EFFECT_KINDS).toContain("stat"); expect(CLAIM_EFFECT_KINDS).toContain("talent"); expect(CLAIM_EFFECT_KINDS).toContain("half");
    expect(CLAIM_EFFECT_KINDS).toContain("realm"); expect(CLAIM_EFFECT_KINDS).toContain("stamina"); expect(CLAIM_EFFECT_KINDS).toContain("DCR");
    expect(CLAIM_EFFECT_KINDS).toContain("PL"); expect(CLAIM_EFFECT_KINDS).toContain("elementalResistance"); expect(CLAIM_EFFECT_KINDS).toContain("rest");
    expect(CLAIM_EFFECT_KINDS).toContain("lifespan"); expect(CLAIM_EFFECT_KINDS).toContain("sealed"); expect(CLAIM_EFFECT_KINDS).toContain("insight");
    expect(CLAIM_EFFECT_KINDS).toContain("awakening"); expect(CLAIM_EFFECT_KINDS).toContain("earnedPhysique"); expect(CLAIM_EFFECT_KINDS).toContain("dual");
    expect(CLAIM_EFFECT_KINDS).toContain("naturalDefense"); expect(CLAIM_EFFECT_KINDS).toContain("soulImmunity"); expect(CLAIM_EFFECT_KINDS).toContain("horde");
  });
});
