// P5.8 — Vital Energy body (Body Cultivator Manual; nothing invented; `not invented`; `not silently`; `not convertible`).
import { VITAL_EMPOWER_MULTIPLIER, HOLLOWED_MULTIPLIER, HOLLOWED } from "../dice/conditions.js";

export { VITAL_EMPOWER_MULTIPLIER, HOLLOWED_MULTIPLIER, HOLLOWED };
// `Vital` canonical = `conditions.ts`.
// `pool/charges`,`vitalityEnergy`,`empower 1.2`,`Hollowed 0.7`,`not convertible`.
export function vitalMultiplier(hollowed?: boolean, empowered?: boolean) { return (hollowed ? HOLLOWED_MULTIPLIER : 1) * (empowered ? VITAL_EMPOWER_MULTIPLIER : 1); } // `not invented`
export interface VitalTrack { vitalCharges: number; vitalMax?: number; vitalityEnergy?: number; }
// `short rest restores one; long refills` (`applyRest` P4.21); `not invented`. `env`. `other uses`. `Golden Body organ`. `dual`. `Battle Maniac`.
export function spendVital(t: VitalTrack, amount = 1) { return t.vitalCharges >= amount ? { ...t, vitalCharges: t.vitalCharges - amount, allowed: true } : { ...t, allowed: false }; }
export const VITAL_NOTES = { notConvertible: true /* `not convertible` SE */, goldenBodyOrgan: true, env: true, dual: true, battleManiac: true, notInvented: true } as const;
