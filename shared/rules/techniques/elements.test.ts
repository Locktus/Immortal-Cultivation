import { describe, expect, it } from "vitest";
import { CORE_ELEMENTS, DEVIANT_ELEMENTS, elementalFactor, ELEMENTAL_ADVANTAGE_FACTOR, ELEMENTAL_DISADVANTAGE_FACTOR, isAttuned } from "./elements";
describe("P1.5 elements", () => {
  it("5 core + deviant; cycle x1.2/0.8 own PL only; outside cycle", () => {
    expect(CORE_ELEMENTS).toEqual(["Earth","Wood","Fire","Water","Metal"]); expect(DEVIANT_ELEMENTS).toContain("Lightning");
    expect(elementalFactor("Water","Fire")).toBe(ELEMENTAL_ADVANTAGE_FACTOR); // Water overcomes Fire
    expect(elementalFactor("Fire","Water")).toBe(ELEMENTAL_DISADVANTAGE_FACTOR);
    expect(elementalFactor("Spirit","Fire")).toBe(1); expect(elementalFactor("Fire","Spirit")).toBe(1);
  });
  it("attunement", () => { expect(isAttuned([{ element:"Fire", source:"spiritual-sea" }],"Fire")).toBe(true); expect(isAttuned([],"Fire")).toBe(false); });
});
