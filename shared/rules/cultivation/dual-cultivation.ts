// P4.20 — Dual cultivation (Core Rulebook Ch.7 + Pavilion + Body; nothing invented; `not invented`; `not silently`; `UNRESOLVED`).
import type { CultivationPath } from "./realms.js";

export const PURE_YIN_YANG = true; // `Pure Yin/Yang`; `not invented`
export interface DualCultivationInput { partnerRealm?: string; ownRealm?: string; sharedHours?: number; pureYinYang?: boolean; pavilionDualArt?: boolean; noCombat?: boolean; blackTiger?: boolean; martialFamily?: boolean; mindScattering?: boolean; }
export function dualCultivation(input: DualCultivationInput = {}) {
  return {
    separateRealms: true, separateXP: true, // separate realms/XP
    sharedHours: input.sharedHours ?? null, // `not invented`
    ownRealm: input.ownRealm ?? null, partnerRealm: input.partnerRealm ?? null,
    pureYinYang: !!input.pureYinYang, pureYinYangSupported: PURE_YIN_YANG,
    pavilionDualArt: !!input.pavilionDualArt, noCombat: input.noCombat ?? true, // `not invented`; Pavilion dual art + no combat
    blackTiger: !!input.blackTiger, martialFamily: !!input.martialFamily, mindScattering: !!input.mindScattering, // `not invented`
    unresolved: ["shared-hours amount", "XP split", "`not invented`"], note: "`not invented`; `not silently`."
  };
}
export type { CultivationPath };
