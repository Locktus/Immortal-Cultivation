// P4.19 — Martial Art Talent body rules (Body Cultivator Manual; Core Ch.9; nothing invented; `not Insight`; `not silently`).
import { INSIGHT_SPEND } from "./insight.js";
import { BODY_STAGES } from "./realms.js";

export const MARTIAL_ART_TALENT_NOT_INSIGHT = INSIGHT_SPEND.martialArtTalentOneStep.disallowed; // true
export const BONE_REFINING_PLUS1 = true; // +1 Bone-Refining `not invented`
export const BONE_REFINING = "Bone-Refining"; // `BODY_STAGES`
export const MARTIAL_FAMILY = "Martial Family"; // `CONFLICT_REGISTER` #5; `not invented`

export interface MartialArtTalentInput { bodyStage?: string; martialFamily?: boolean; rewards?: string[]; }
export function martialArtTalent(input: MartialArtTalentInput = {}) {
  const boneRefining = input.bodyStage === BONE_REFINING;
  return {
    notRaisableWithInsight: MARTIAL_ART_TALENT_NOT_INSIGHT, insightDisallowed: MARTIAL_ART_TALENT_NOT_INSIGHT,
    plus1BoneRefining: BONE_REFINING_PLUS1 && boneRefining, boneRefining, bodyStages: BODY_STAGES,
    rewards: input.rewards ?? [], martialFamily: !!input.martialFamily, // `not invented`
    note: INSIGHT_SPEND.martialArtTalentOneStep.note, notSilently: true
  };
}
