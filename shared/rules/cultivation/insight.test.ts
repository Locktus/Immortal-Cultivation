import { describe, expect, it } from "vitest";
import { applyComprehensionDiscount, INSIGHT_SPEND, INSIGHT_EARN, COMPREHENSION_DISCOUNTS } from "./insight";
describe("P1.8 Insight", () => {
  it("applyComprehensionDiscount + min1 + floor", () => { expect(applyComprehensionDiscount(4,1)).toBe(3); expect(applyComprehensionDiscount(4,4)).toBe(1); expect(applyComprehensionDiscount(4,1.5)).toBe(3); expect([...COMPREHENSION_DISCOUNTS]).toEqual([0,1,2,3,5,6]); });
  it("cultivation always 3 undiscounted; martialArt not buyable; †", () => { expect(INSIGHT_SPEND.cultivationTalentOneStep).toMatchObject({ base:3, comprehensionDiscountable:false }); expect(INSIGHT_SPEND.martialArtTalentOneStep.disallowed).toBe(true); expect(INSIGHT_SPEND.advanceMasteryOneStep.bases).toEqual([1,2,4,7,12]); expect(INSIGHT_EARN.session).toBe(1); });
});
