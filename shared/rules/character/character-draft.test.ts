import { describe, expect, it } from "vitest";
import { CHARACTER_CREATION_STEPS, createCharacterDraftState, isCharacterCreationStepIndex } from "./character-draft";

describe("character draft framework", () => {
  it("creates an unresolved draft rather than approved character rules", () => {
    const draft = createCharacterDraftState("Draft Character");

    expect(draft.status).toBe("DRAFT");
    expect(draft.identity.name).toBe("Draft Character");
    expect(draft.rulesStatus).toBe("NOT_REVIEWED");
  });

  it("validates framework step indexes without inventing mechanics", () => {
    expect(CHARACTER_CREATION_STEPS).toHaveLength(9);
    expect(isCharacterCreationStepIndex(0)).toBe(true);
    expect(isCharacterCreationStepIndex(8)).toBe(true);
    expect(isCharacterCreationStepIndex(9)).toBe(false);
  });
});
