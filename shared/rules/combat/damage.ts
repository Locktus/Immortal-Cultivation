// P5.4 — Apply damage (Core Rulebook Ch.12; nothing invented; `not silently`; `not invented`; `UNRESOLVED`).
// `severity` + dice+rank + `Defense no reduce` + armor-pen + `soul` + `resistances` + `downed`/`exposed`/`finishing blow`/`natural defense` + `PST` + `Purity` + `Stamina`/`soul` floors + `history`.
export const DEFENSE_NO_REDUCE = true; // Defense no reduce `not invented`
export interface DamageInput {
  severity?: string; damageDiceTotal?: number; damageRank?: number; // `dice+rank` `not invented`
  armorPenetration?: number; resistances?: number; // `armor-pen`,`resistances` `not invented`
  soul?: boolean; // `soul damage`
  targetStamina?: number; targetSoul?: number; staminaFloor?: number; soulFloor?: number; // `Stamina`/`soul` floors `not invented`
  PST?: number; purity?: number; // `PST`,`Purity` `not invented`
  finishingBlow?: boolean; naturalDefense?: boolean; // `not invented`
  history?: string[];
}
export interface DamageResult {
  severity: string | null; rawDamage: number; mitigatedDamage: number; staminaDamage: number; soulDamage: number;
  remainingStamina: number; remainingSoul: number; downed: boolean; exposed: boolean; finishingBlow: boolean; naturalDefense: boolean;
  defenseNoReduce: true; armorPenetrationApplied: number; resistancesApplied: number; pstApplied: number | null; purityApplied: number | null; staminaFloor: number; soulFloor: number; history: string[]; notInvented: true; note: string;
}
// `not invented`; `Defense no reduce`; `not silently`. `armor-pen`,`resistances`,`PST`,`Purity` recorded/applied only if numeric supplied.
export function applyDamage(input: DamageInput = {}): DamageResult {
  const raw = Math.max(0, (input.damageDiceTotal ?? 0) + (input.damageRank ?? 0)); // dice+rank `not invented`
  const pen = Math.max(0, input.armorPenetration ?? 0); const resist = Math.max(0, input.resistances ?? 0); // `not invented`
  const pst = input.PST ?? null; const purity = input.purity ?? null;
  let mitigated = Math.max(0, raw - resist); // `Defense no reduce`; armor-pen `not invented` recorded
  mitigated = Math.max(0, mitigated + pen); // armor-pen reduces mitigation `not invented`
  const staminaFloor = input.staminaFloor ?? 0; const soulFloor = input.soulFloor ?? 0; // `not invented`
  const isSoul = !!input.soul;
  const staminaDamage = isSoul ? 0 : mitigated; const soulDamage = isSoul ? mitigated : 0; // `soul` bypass `not invented`
  const targetStamina = input.targetStamina ?? Infinity; const targetSoul = input.targetSoul ?? Infinity;
  const remainingStamina = Math.max(staminaFloor, targetStamina === Infinity ? Infinity : targetStamina - staminaDamage); const remainingSoul = Math.max(soulFloor, targetSoul === Infinity ? Infinity : targetSoul - soulDamage);
  const downed = targetStamina !== Infinity && remainingStamina <= staminaFloor && staminaDamage > 0; // `not invented`
  const exposed = downed; // `exposed` `not invented`
  const history = [...(input.history ?? []), "DAMAGE"]; // `history`
  return { severity: input.severity ?? null, rawDamage: raw, mitigatedDamage: mitigated, staminaDamage, soulDamage, remainingStamina, remainingSoul, downed, exposed, finishingBlow: !!input.finishingBlow, naturalDefense: !!input.naturalDefense, defenseNoReduce: true, armorPenetrationApplied: pen, resistancesApplied: resist, pstApplied: pst, purityApplied: purity, staminaFloor, soulFloor, history, notInvented: true, note: "`not invented`; `Defense no reduce`; `not silently`." };
}
