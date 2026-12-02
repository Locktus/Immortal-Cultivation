import { describe, expect, it } from "vitest";
import { ROLL_TYPE_REGISTRY, CURRENT_ROLL_TYPES } from "./roll-type";

describe("P1.10 rollType registry", () => {
  it("implemented core-roll + combat-clash + P3; remaining planned; not invented", () => {
    expect(CURRENT_ROLL_TYPES).toContain("core-roll");
    expect(CURRENT_ROLL_TYPES).toContain("combat-clash");
    expect(ROLL_TYPE_REGISTRY["core-roll"].status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY["combat-clash"].status).toBe("IMPLEMENTED");
    // P3.1-P3.9 implemented
    expect(ROLL_TYPE_REGISTRY.contested.status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY.resolve.status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY["spell-combination"].status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY["mind-scattering"].status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY.breakthrough.status).toBe("IMPLEMENTED");
    expect(ROLL_TYPE_REGISTRY.tribulation.calculation).toContain("not invented");
    expect(ROLL_TYPE_REGISTRY["mind-scattering"].source).toContain("Body");
    // still planned (not invented)
    expect(ROLL_TYPE_REGISTRY.learning.status).toBe("PLANNED");
    expect(ROLL_TYPE_REGISTRY.crafting.status).toBe("PLANNED");
    expect(ROLL_TYPE_REGISTRY.rescue.status).toBe("PLANNED");
  });
});
