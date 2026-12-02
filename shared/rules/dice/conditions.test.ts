import { describe, expect, it } from "vitest";
import { CONDITIONS, EXHAUSTION_SE_FACTOR, EXHAUSTION_STAMINA_FACTOR, DOWNED_WAKE_STAMINA, VITAL_EMPOWER_MULTIPLIER, HOLLOWED_MULTIPLIER, SOUL_TRACK_MULTIPLIER, SHORT_REST_STAMINA_MIN, RESCUE_DN } from "./conditions";
describe("P1.7 rest/exhaustion/conditions/downed/soul/vital", () => {
  it("short/long rest + exhaustion + min + chronic half", () => { expect(SHORT_REST_STAMINA_MIN).toBe(1); expect(EXHAUSTION_SE_FACTOR).toBe(0.5); expect(EXHAUSTION_STAMINA_FACTOR).toBe(0.6); });
  it("downed + rescue + soul + vital + hollowed + backlash", () => { expect(DOWNED_WAKE_STAMINA).toBe(1); expect(RESCUE_DN).toBe(12); expect(SOUL_TRACK_MULTIPLIER).toBe(10); expect(VITAL_EMPOWER_MULTIPLIER).toBe(1.2); expect(HOLLOWED_MULTIPLIER).toBe(0.7); expect(CONDITIONS).toContain("Hollowed"); expect(CONDITIONS).toContain("QiDeviation"); });
});
