import { describe, expect, it } from "vitest";
import {
  DN_EASY, DN_MODERATE, DN_HARD, DN_VERY_HARD, DN_EXTREME, DN_NEAR_IMPOSSIBLE, DN_MYTHIC,
  degreeFor, DEGREE_EFFECT, CULTIVATION_CHECK_DN, SOCIAL_DN, KNOWLEDGE_DN, RESOLVE_DN, WEAK_POINT_BONUS, WEAK_POINT_CAP,
  PROFICIENCY_DN, HORDE_TRAITS, HORDE_LEVERS, HORDE_BREAK_BASE, THREAT_TIERS
} from "./dn";

describe("P1.9 DN + degree->effect + tables + horde + threat", () => {
  it("DN presets 8/12/16/20/24/28/32+", () => {
    expect([DN_EASY, DN_MODERATE, DN_HARD, DN_VERY_HARD, DN_EXTREME, DN_NEAR_IMPOSSIBLE, DN_MYTHIC]).toEqual([8, 12, 16, 20, 24, 28, 32]);
  });
  it("degreeFor + DEGREE_EFFECT", () => {
    expect(degreeFor(-5)).toBe("COMPLICATION"); expect(degreeFor(-1)).toBe("SIMPLE_FAILURE"); expect(degreeFor(0)).toBe("NARROW_SUCCESS");
    expect(degreeFor(4)).toBe("CLEAN_SUCCESS"); expect(degreeFor(9)).toBe("STRONG_SUCCESS"); expect(degreeFor(10)).toBe("EXCEPTIONAL");
    expect(DEGREE_EFFECT.EXCEPTIONAL).toContain("Insight");
  });
  it("cultivation/social/knowledge/resolve/weak-point/proficiency", () => {
    expect(CULTIVATION_CHECK_DN.attemptingBreakthroughMinimalResources).toBe(20); expect(CULTIVATION_CHECK_DN.absorbingElixirOneRealmAbove).toBe(16);
    expect(SOCIAL_DN.Friendly).toBe(8); expect(SOCIAL_DN["Sworn enemy"]).toBe(24); expect(KNOWLEDGE_DN.commonKnowledge).toBe(8); expect(RESOLVE_DN).toEqual([8, 12, 16, 20]);
    expect(WEAK_POINT_BONUS.EXCEPTIONAL).toBe(4); expect(WEAK_POINT_CAP).toBe(4); expect(PROFICIENCY_DN.Grandmaster).toBe(25);
  });
  it("horde + threat", () => { expect(HORDE_TRAITS).toContain("Momentum"); expect(HORDE_LEVERS).toContain("Strike"); expect(HORDE_BREAK_BASE).toBe(25); expect(THREAT_TIERS).toContain("Calamity"); });
});
