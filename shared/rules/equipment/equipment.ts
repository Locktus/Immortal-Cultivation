// P8.8 — `Equipment` model + rank + stats + type + effect + durability + `not invented`.
// `damage/lose rank/break` + `repair` + `realm req` + `compatibility` + `universal relics` + `PL` + `starting` + `not invented`. `not silently`.
export interface Equipment {
  id?: string; name: string; rank?: number; type?: string; // `rank`,`type`
  stats?: Record<string, number>; effect?: string; // `stats`,`effect`
  durability?: number; durabilityMax?: number; // `durability`
  damage?: number; lostRank?: number; broken?: boolean; // `damage/lose rank/break` `not invented`
  repairable?: boolean; realmRequirement?: string; // `repair`,`realm req`
  compatibility?: string; universalRelic?: boolean; // `compatibility`,`universal relics`
  powerLevelBonus?: number; starting?: boolean; // `PL`,`starting` `not invented`
}
export function equipment(e: Equipment) {
  return { ...e, rank: e.rank ?? null, type: e.type ?? null, stats: e.stats ?? {}, effect: e.effect ?? null, durability: e.durability ?? null, broken: !!e.broken, lostRank: e.lostRank ?? 0, repairable: e.repairable ?? true, realmRequirement: e.realmRequirement ?? null, compatibility: e.compatibility ?? null, universalRelic: !!e.universalRelic, powerLevelBonus: e.powerLevelBonus ?? null, starting: !!e.starting, notInvented: true }; // `not invented`. `not silently`. `not double-count` `P5`.
}
export const EQUIPMENT_NOTES_P8 = { notInvented: true, notSilently: true } as const;
