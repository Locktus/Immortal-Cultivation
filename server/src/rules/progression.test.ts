import { describe, expect, it } from "vitest";
import {
  applyComprehensionDiscount,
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
  });

  it("calculates timeskip XP", () => {
    expect(applyDailyXP(40, 18, 30)).toBe(21600);
  });
});
