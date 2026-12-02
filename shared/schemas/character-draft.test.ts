import { describe, expect, it } from "vitest";
import { CharacterCreationStatusSchema, CharacterDraftStateSchema } from "./character-draft";

describe("shared CharacterDraftState Zod schema (C22)", () => {
  it("accepts canonical creation statuses incl. COMPLETE and PENDING_RULE_APPROVAL", () => {
    expect(CharacterCreationStatusSchema.safeParse("DRAFT").success).toBe(true);
    expect(CharacterCreationStatusSchema.safeParse("PENDING_RULE_APPROVAL").success).toBe(true);
    expect(CharacterCreationStatusSchema.safeParse("COMPLETE").success).toBe(true);
    expect(CharacterCreationStatusSchema.safeParse("DONE").success).toBe(false);
  });

  it("validates full draft state shape without inventing mechanics", () => {
    const ok = CharacterDraftStateSchema.safeParse({
      status: "COMPLETE",
      currentStep: 8,
      completedSteps: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      identity: { name: "Lin Yue", age: "20", description: "", appearance: "" },
      rulesStatus: "RULE_EXTRACTED"
    });
    expect(ok.success).toBe(true);

    const badRules = CharacterDraftStateSchema.safeParse({
      status: "DRAFT", currentStep: 0, completedSteps: [], identity: { name: "x" }, rulesStatus: "COMPLETE"
    });
    expect(badRules.success).toBe(false);

    const badStatus = CharacterDraftStateSchema.safeParse({
      status: "COMPLETE", currentStep: 99, completedSteps: [], identity: { name: "x" }, rulesStatus: "NOT_REVIEWED"
    });
    expect(badStatus.success).toBe(false);
  });
});
