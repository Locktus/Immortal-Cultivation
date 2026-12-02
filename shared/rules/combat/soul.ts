// P5.6 — Soul combat (Core Rulebook Ch.4/12; nothing invented; `not invented`; `not silently`; `UNRESOLVED`).
import { SOUL_TRACK_MULTIPLIER, SOUL_DAMAGE_BYPASS_DEFENSE } from "../dice/conditions.js";

export { SOUL_TRACK_MULTIPLIER, SOUL_DAMAGE_BYPASS_DEFENSE };
export const SOUL_TRACK_BASE = SOUL_TRACK_MULTIPLIER; // `soulTrack` = SoulDefenseRank ×10 `not invented`
// `soulTrack` = SoulDefenseRank ×10.
export function soulTrack(soulDefenseRank: number) { return Math.max(0, soulDefenseRank) * SOUL_TRACK_MULTIPLIER; }
// `Soul Strength vs Soul Defense`; `soul damage` rank; `not invented`.
export function soulRollVsSoul(soulStrength: number, soulDefense: number) { return soulStrength > soulDefense; }
export interface SoulDamageInput { amount: number; currentSoul: number; maxSoul?: number; soulDefenseRank?: number; bypassDefense?: boolean; }
export function applySoulDamage(input: SoulDamageInput) {
  const track = input.soulDefenseRank != null ? soulTrack(input.soulDefenseRank) : input.maxSoul ?? input.currentSoul; // `soulTrack`
  const amount = Math.max(0, input.amount); const remaining = Math.max(0, (input.currentSoul ?? track) - amount); // `not invented`
  return { soulTrack: track, soulDamage: amount, remainingSoul: remaining, soulDestroyed: remaining <= 0, bypassDefense: input.bypassDefense ?? SOUL_DAMAGE_BYPASS_DEFENSE, soulStrengthVsSoulDefense: true, condition: remaining <= 0 ? "SoulDestroyed" : null, note: "`not invented`." };
}
// `not invented`. `Conflagrated Knowledge Sea`,`Golden Body` soul ward,`Soul Palace`.
export const SOUL_COMBAT_NOTES = { conflagratedKnowledgeSea: true, goldenBodySoulWard: true, soulPalace: true, soulDestroyed: true, notInvented: true } as const;
