// P1.7 — Canonical rest / exhaustion / conditions / downed / soul / vital / backlash (Core Ch.3/4/12/16; Body; nothing invented).
// `Condition` statuses; `Rest`; `Exhaustion`; `Downed`; `Soul`; `Vital`; `Hollowed`; `QiDeviation`; `Backlash`. See P4.22/P5.

// Rest (Core Ch.3; Body hours). Short 1h; Long 8h spirit / 6h body-until-Nirvana / none after; `Chronic Illness` half.
export interface Rest {
  type: "short" | "long";
  // short: SE + SE Rank; Stamina + half Strength Rank min1; `Chronic Illness` half; Vital +1; env; 
  // long: full SE + Stamina; full; ends Exhaustion; (body sleep)...
}
export const SHORT_REST_SE = "SE Rank";
export const SHORT_REST_STAMINA_MIN = 1; // half Strength Rank, minimum 1
export const LONG_REST_HOURS = 8; // spirit; body 6 until Nirvana; 24 after; `Chronic Illness`...

// Exhaustion (Core Ch.3; Body). full day+night no long rest while traveling/laboring/fighting; current SE→half, Stamina→60%; ends long rest; short rests normal.
export interface Exhaustion { active: boolean; currentSeFactor: number; currentStaminaFactor: number; }
export const EXHAUSTION_SE_FACTOR = 0.5; export const EXHAUSTION_STAMINA_FACTOR = 0.6;
// body exhaustion thresholds (Body Part II; not invented): MortalFlesh..SoulForming 3 days; MindScattering..Sarira month; Nirvana+ n/a
export type ExhaustionProfile = "STANDARD" | "BODY_3_DAYS" | "BODY_1_MONTH" | "NONE";

// Conditions / status effects (not invented; recorded; restorable). 
export const CONDITIONS = [
  "Advantage", "Pressure", "Exhausted", "Downed", "Exposed", "Unconscious", "Incapacitated",
  "Hollowed", "VitalEmpowered", "QiDeviation", "Backlash", "MildBacklash", "SevereBacklash", "CatastrophicBacklash",
  "RealmRegression", "StatPenalty", "MaxStaminaReduced", "MeridianDamage", "SealedQi", "Numb", "PressureOnCultivation",
  "HalfStaminaOnRest", "SealedBodyPhysique", "ChronicIllness", "SwornVow", "Hunted", "BurdenOfDebt",
  "SoulDestroyed", "Dead", "Revived", "NarrowSuccessUnstable", "MindScattered" // `UNRESOLVED`/narrative; not invented
] as const;
export type Condition = (typeof CONDITIONS)[number] | string;

// Downed (Core Ch.12). 0 Stamina → incapacitated+unconscious+vulnerable; finishing blow no roll unless defense/natural body; wake 1h@1 or restored; exposed d6 1-2 kill; rescue.
export interface Downed { downed: boolean; exposed: boolean; }
export const DOWNED_WAKE_HOURS = 1; export const DOWNED_WAKE_STAMINA = 1;
export const EXPOSED_D6_KILL_ON = [1, 2];
export const RESCUE_DN = 12; export const RESCUE_DN_COLLAPSED = 16;

// Soul (Core Ch.4/12). separate track; `soulTrack`=SoulDefenseRank×10; Soul Strength vs Soul Defense; bypass Defense; 0→death.
export const SOUL_TRACK_MULTIPLIER = 10;
export const SOUL_DAMAGE_BYPASS_DEFENSE = true;

// Vital Energy (Body; distinct from SE; not convertible). charges; empower ×1.2; Hollowed ×0.7; recovery; env. (P7.)
export type Vital = number; // charges
export const VITAL_EMPOWER_MULTIPLIER = 1.2; export const HOLLOWED_MULTIPLIER = 0.7;
export const HOLLOWED = "Hollowed"; // no charges left; short rest restores one; long refills
export type Hollowed = boolean;

// Qi deviation / backlash (Core Ch.3/8/16; Body; not invented). `Pressure` etc; `UNRESOLVED` recorded.
export type QiDeviation = boolean;
export type BacklashSeverity = "Mild" | "Severe" | "Catastrophic"; // + realm regression + insight restitution etc; `not invented`

// P3.10 — Rest endpoints + recovery (Core Ch.3; Body; nothing invented; see Phase 4 rest chunks for persisted combat rest).
// short 1h: SE + `SHORT_REST_SE`; Stamina + half Strength Rank min1; `Chronic Illness` half; `HalfStaminaOnRest`; Vital +1; env.
// long 8h spirit (6h body-until-Nirvana/24h after/none; `not invented` hours here): full SE + Stamina; ends Exhaustion; `Chronic Illness` half.
export interface RestState {
  currentStamina: number; maxStamina: number; currentSpiritEnergy: number; maxSpiritEnergy: number;
  strengthRank?: number; seRank?: number; exhausted?: boolean; chronicIllness?: boolean; halfStaminaOnRest?: boolean;
  vitalCharges?: number; vitalMax?: number;
}
export interface RestResult extends RestState { restType: "short" | "long"; staminaRecovered: number; spiritEnergyRecovered: number; vitalRecovered: number; exhaustionEnded: boolean; }
function half(x: number) { return Math.floor(x / 2); }
export function applyRest(state: RestState, restType: "short" | "long"): RestResult {
  const staminaCap = Math.max(0, state.maxStamina); const seCap = Math.max(0, state.maxSpiritEnergy);
  const halfPenalty = state.chronicIllness || state.halfStaminaOnRest; // `Chronic Illness` half / `HalfStaminaOnRest`
  if (restType === "short") {
    let staminaRec = Math.max(SHORT_REST_STAMINA_MIN, half(state.strengthRank ?? 1)); // half Strength Rank, minimum 1
    const seRec = state.seRank ?? 0; // `SHORT_REST_SE` = SE Rank; `not invented` if unknown
    if (halfPenalty) { staminaRec = half(staminaRec); } // Chronic Illness half (still min applied before halving per `not invented`); keep ≥0
    const currentStamina = Math.min(staminaCap, state.currentStamina + staminaRec);
    const currentSpiritEnergy = Math.min(seCap, state.currentSpiritEnergy + (halfPenalty ? half(seRec) : seRec));
    const vitalRecovered = state.vitalMax != null || state.vitalCharges != null ? 1 : 0; // short rest restores one; long refills
    const vitalCharges = state.vitalCharges != null ? Math.min(state.vitalMax ?? Infinity, state.vitalCharges + vitalRecovered) : state.vitalCharges;
    return { ...state, currentStamina, currentSpiritEnergy, vitalCharges, restType, staminaRecovered: currentStamina - state.currentStamina, spiritEnergyRecovered: currentSpiritEnergy - state.currentSpiritEnergy, vitalRecovered, exhaustionEnded: false }; // short rests normal; exhaustion not ended
  }
  // long rest: full recovery; ends Exhaustion; `Chronic Illness` half; `HalfStaminaOnRest`.
  const staminaTarget = halfPenalty ? half(staminaCap) : staminaCap;
  const seTarget = halfPenalty ? half(seCap) : seCap;
  const currentStamina = Math.max(state.currentStamina, staminaTarget); const currentSpiritEnergy = Math.max(state.currentSpiritEnergy, seTarget);
  const vitalCharges = state.vitalCharges != null ? (halfPenalty ? half(state.vitalMax ?? state.vitalCharges) : (state.vitalMax ?? state.vitalCharges)) : state.vitalCharges; // long refills
  const vitalRecovered = (vitalCharges ?? 0) - (state.vitalCharges ?? 0);
  return { ...state, currentStamina, currentSpiritEnergy, vitalCharges, exhausted: false, restType, staminaRecovered: currentStamina - state.currentStamina, spiritEnergyRecovered: currentSpiritEnergy - state.currentSpiritEnergy, vitalRecovered, exhaustionEnded: !!state.exhausted };
}
// Exhaustion factors applied to current maxima by caller when `exhausted` (Core Ch.3; `not invented`).
export const EXHAUSTION_CURRENT_SE_FACTOR = EXHAUSTION_SE_FACTOR; export const EXHAUSTION_CURRENT_STAMINA_FACTOR = EXHAUSTION_STAMINA_FACTOR;
export const LONG_REST_HOURS_SPIRIT = LONG_REST_HOURS; export const SHORT_REST_HOURS = 1;
