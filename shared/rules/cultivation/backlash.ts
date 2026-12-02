// P4.17 — Narrative backlash (Core Rulebook Ch.3/8/16; Body; nothing invented; `UNRESOLVED`; `not silently`).
// mild/severe/catastrophic + `Pressure` + stat/Stamina + realm regression + Insight loss + meridians + `Qi deviation`. `not invented`.
import type { BacklashSeverity } from "../dice/conditions.js";

export const BACKLASH_SEVERITIES: readonly BacklashSeverity[] = ["Mild", "Severe", "Catastrophic"];
export const BACKLASH_CONDITIONS = { Mild: "MildBacklash", Severe: "SevereBacklash", Catastrophic: "CatastrophicBacklash" } as const; // `CONDITIONS`
export interface NarrativeBacklashInput { severity?: BacklashSeverity; }
export interface NarrativeBacklash { severity: BacklashSeverity; condition: string; pressure: true; statPenalty: boolean; staminaLoss: boolean; realmRegression: boolean; insightLoss: number | null; meridians: boolean; qiDeviation: boolean; notInvented: true; gmRuling: true; notSilently: true; note: string; }
// `not invented` numbers; `Pressure` always; named effects recorded not auto-applied numeric; `Qi deviation`. 
export function narrativeBacklash(input: NarrativeBacklashInput = {}): NarrativeBacklash {
  const severity = input.severity ?? "Mild"; const key = BACKLASH_CONDITIONS[severity];
  return {
    severity, condition: key, pressure: true, // `Pressure`
    statPenalty: severity !== "Mild", staminaLoss: true, realmRegression: severity === "Catastrophic", insightLoss: null /* `not invented` */, meridians: severity !== "Mild" /* `MeridianDamage` */, qiDeviation: true /* `QiDeviation` */,
    notInvented: true, gmRuling: true, notSilently: true, note: "`not invented`; `not silently`; `GM ruling`; `Qi deviation`."
  };
}
