import { describe, expect, it } from "vitest";
import {
  CHARACTER_CREATION_STATUSES,
  CHARACTER_CREATION_STEPS,
  CHARACTER_RULES_STATUSES,
  createCharacterDraftState,
  isCharacterCreationStatus,
  isCharacterCreationStepIndex,
  isCharacterRulesStatus
} from "./character-draft";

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

  it("uses one canonical creation-status set incl. PENDING_RULE_APPROVAL and COMPLETE (C22)", () => {
    expect(CHARACTER_CREATION_STATUSES).toEqual(["DRAFT", "PENDING_RULE_APPROVAL", "COMPLETE"]);
    expect(isCharacterCreationStatus("DRAFT")).toBe(true);
    expect(isCharacterCreationStatus("PENDING_RULE_APPROVAL")).toBe(true);
    expect(isCharacterCreationStatus("COMPLETE")).toBe(true);
    expect(isCharacterCreationStatus("PENDING_RULE_APPROVAL_X")).toBe(false);
    expect(isCharacterCreationStatus("draft")).toBe(false);
  });

  it("keeps rulesStatus provenance separate from creation status (C22)", () => {
    expect(CHARACTER_RULES_STATUSES).toEqual(["NOT_REVIEWED", "SOURCE_IDENTIFIED", "RULE_EXTRACTED"]);
    expect(isCharacterRulesStatus("RULE_EXTRACTED")).toBe(true);
    expect(isCharacterRulesStatus("COMPLETE")).toBe(false);
  });
});
