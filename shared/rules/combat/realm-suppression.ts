// P5.11 — Realm suppression + `+2 speed/realm` (Core Rulebook Ch.12; nothing invented; `not silently`).
// auto from realms; `realmGap`; `3+ scene`; `realmAdvantageSide`; `Pressure` for contested Core vs realm. `not invented`.
import type { RealmAdvantageSide } from "../dice/dice.js";

export const SPEED_PER_REALM = 2; // `+2 speed/realm`
export const REALM_GAP_SCENE = 3; // `3+ scene` `not invented`
// `realmGap`; suppression `0.7`/`0.5` (`dice.ts` `realmSuppressionFactor`); `not invented`.
export const REALM_SUPPRESSION_FACTOR = { gap1: 0.7, gap2: 0.5, none: 1 } as const;
export function realmSuppressionFactor(realmGap: number) { return realmGap === 1 ? REALM_SUPPRESSION_FACTOR.gap1 : realmGap === 2 ? REALM_SUPPRESSION_FACTOR.gap2 : REALM_SUPPRESSION_FACTOR.none; }
export function realmSpeedBonus(realmAdvantageSide: RealmAdvantageSide, realmGap: number) { return realmAdvantageSide === "NONE" ? 0 : realmGap * SPEED_PER_REALM; } // `+2 speed/realm`; `not invented`
export function isThreePlusScene(realmGap: number) { return realmGap >= REALM_GAP_SCENE; } // `3+ scene`
// `Pressure` for contested Core vs realm; `not invented`. (combat `rollPowerLevelClash` separate.)
export const REALM_PRESSURE_CONTESTED_CORE = true; export type { RealmAdvantageSide };
