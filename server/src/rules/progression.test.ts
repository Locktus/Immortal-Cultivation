import { describe, expect, it } from "vitest";
import {
  applyComprehensionDiscount,
  talentFromStep,
  comprehensionAdjustedTalentCost,
  applyDailyXP,
  calculateBodyDCR,
  calculateSpiritDCR,
  insightCostForTalentPurchase
} from "./progression.js";

describe("verified progression rules", () => {
  it("calculates the Lin Yue DCR example", () => {
    expect(calculateSpiritDCR({
      techniqueBase: 2,
      cultivationTalent: "Superior",
      willpowerRank: 5,
      opportunityModifier: 1,
      mastery: "Basic"
    })).toBe(44);
  });

  it("calculates body cultivation DCR", () => {
    expect(calculateBodyDCR({ martialArtTalent: "Superior", materialModifier: 2 })).toBe(8);
  });

  it("uses verified Insight costs and discounts", () => {
    expect(insightCostForTalentPurchase({ talent: "cultivation", targetStep: 3 })).toBe(3);
    expect(applyComprehensionDiscount(4, 2)).toBe(2);
    expect(applyComprehensionDiscount(20, 4)).toBe(15);
    expect(applyComprehensionDiscount(20, 5)).toBe(14);
    expect(comprehensionAdjustedTalentCost("cultivation", 3, 5)).toBe(3);
    expect(comprehensionAdjustedTalentCost("weapon", 20, 5)).toBe(14);
  });

  it("calculates timeskip XP", () => {
    expect(applyDailyXP(40, 18, 30)).toBe(21600);
  });
});


describe("P0.22 regression sweep", () => {
  it("talentFromStep floors half-rank and clamps (C5); Comprehension discount uses integer step", () => {
    expect(talentFromStep(1.5)).toBe("Average"); // half-rank in Talent does not raise step
    expect(talentFromStep(1)).toBe("Average");
    expect(talentFromStep(2.9)).toBe("Superior");
    expect(talentFromStep(-1)).toBe("Inferior");
    expect(talentFromStep(99)).toBe("God");
    expect(talentFromStep(Number.NaN)).toBe("Inferior");
    expect(applyComprehensionDiscount(4, 1.5)).toBe(3); // no NaN; discount step = floor(1.5)=1 -> -1
    expect(applyComprehensionDiscount(4, 4.5)).toBe(1); // Saint -5 -> min 1
    expect(applyComprehensionDiscount(4, 5)).toBe(1);   // God -6 -> min 1
  });

  it("C1/C2 talent tables match Core Rulebook Ch.4", () => {
    expect(applyComprehensionDiscount(4, 0)).toBe(4); // Inferior 0
    expect(applyComprehensionDiscount(4, 1)).toBe(3); // Average -1
    expect(applyComprehensionDiscount(4, 2)).toBe(2); // Superior -2
    expect(applyComprehensionDiscount(4, 3)).toBe(1); // Supreme -3
    expect(applyComprehensionDiscount(4, 4)).toBe(1); // Saint -5 min1
    expect(applyComprehensionDiscount(4, 5)).toBe(1); // God -6 min1
  });

  it("C2 Cultivation Talent is always 3 and undiscounted", () => {
    expect(comprehensionAdjustedTalentCost("cultivation", 3, 5)).toBe(3);
    expect(comprehensionAdjustedTalentCost("comprehension", 3, 5)).toBe(1);
  });

  it("Cultivation DCR + body DCR match verified formulas", () => {
    expect(calculateSpiritDCR({ techniqueBase: 2, cultivationTalent: "Superior", willpowerRank: 5, opportunityModifier: 1, mastery: "Basic" })).toBe(44); // Lin Yue
    expect(calculateBodyDCR({ martialArtTalent: "Superior", materialModifier: 2 })).toBe(8);
  });
});
