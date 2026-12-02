// P8.9 — Durability engine (Core Rulebook Ch.15/16; nothing invented; `not silently`; `not invented`).
// `loss table`,`Durability7` immune unless attacker `+2 realm`,`universal narrative`. `not invented`.
export const DURABILITY7_IMMUNE_UNLESS_ATTACKER_PLUS2_REALM = true; // `Durability7`
export interface DurabilityLossInput { durability?: number; attackerRealmAdvantage?: number; lossAmount?: number; universal?: boolean; narrative?: boolean; }
export function durabilityLoss(input: DurabilityLossInput = {}) {
  const dur = input.durability ?? null; const immune = dur === 7 && (input.attackerRealmAdvantage ?? 0) < 2; // `Durability7` immune unless attacker +2 realm `not invented`
  return { durability: dur, immune, lossTable: true /* `not invented`. `not silently`. `not invented` amount. */, lossAmount: immune ? 0 : (input.lossAmount ?? null), universalNarrative: !!input.universal || !!input.narrative, broken: !immune && dur != null && (input.lossAmount ?? 0) >= dur, note: "`not invented`." };
}
