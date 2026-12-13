import { describe, expect, it } from "vitest";
import { DEFAULT_EQUIPMENT_SLOT_NAMES, defaultEquipmentSlots, withDefaultEquipmentSlots } from "./character-sheet";

describe("default equipment slots", () => {
  it("pre-generates Head, Left Arm, Right Arm, Boot, Legs, Chest, Belt and two accessory slots", () => {
    let n = 0;
    const slots = defaultEquipmentSlots(() => `id-${++n}`);
    expect(slots.map((s) => s.name)).toEqual(["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"]);
    expect(slots.map((s) => s.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(DEFAULT_EQUIPMENT_SLOT_NAMES.length).toBe(9);
  });

  it("seeds slots when characterData has no sheet, and keeps other sheet data", () => {
    const seeded = withDefaultEquipmentSlots({ identity: { name: "X" } }, () => "slot-1");
    const sheet = seeded.sheet as { equipmentSlots: Array<{ name: string }> };
    expect(sheet.equipmentSlots.map((s) => s.name)).toEqual([...DEFAULT_EQUIPMENT_SLOT_NAMES]);
    expect(seeded.identity).toEqual({ name: "X" });
  });

  it("respects an existing slots array, including an explicitly empty one", () => {
    const custom = { sheet: { equipmentSlots: [{ id: "c1", name: "Custom", order: 0 }] } };
    expect(withDefaultEquipmentSlots(custom, () => "unused")).toBe(custom);
    const emptied = { sheet: { equipmentSlots: [] as unknown[] } };
    expect(withDefaultEquipmentSlots(emptied, () => "unused")).toBe(emptied);
  });
});
