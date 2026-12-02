// P2.3 — Canonical starting kit (Core Ch.5 "Your Starting Kit"; Cultivator's Codex; Body Manual Part IV; nothing invented).
// `CONFLICT_REGISTER` #4/#5/#6/#7 flagged; `UNRESOLVED`/`GM approval`. 

export interface StartingKit {
  // Cultivation technique (Ch.5/8)
  cultivationTechnique: { grade: "Mortal" | "Spirit" | "Heaven" | string; mastery: "Basic"; description?: string };
  // One martial art or Rank-1 spell (Ch.5; Cultivation Family +Rank-2 spell)
  startingArtOrSpell: { kind: "martial-art" | "spell" | string; mastery: "Basic"; rank?: number; name?: string };
  // Weapon proficiency (Ch.5/11): Basic in one + Proficient one w/ GM; Untrained −2; Rank1 +1; Basic +0
  weaponProficiency: { basic: string[]; proficient?: string[]; untrained?: string[]; rank1WeaponOrToolPlus1PL: true };
  // Equipment + wealth
  rank1WeaponOrTool: { name?: string; plus1PL: true };
  travelingClothes: true; pack: true; crowns: number; // 100 + background grants
  backgroundGrants: { spiritStones?: { low?: number; mid?: number; high?: number; superior?: number }; blueprints?: number; beastCompanion?: boolean; householdPhysician?: boolean; regimen?: boolean; note?: string[] };
  // Realm start
  realmStart: { spirit?: string; body?: string; realmBonus: number; note?: string };
  insight: 0;
}

export function baseStartingKit(): StartingKit {
  return {
    cultivationTechnique: { grade: "Mortal", mastery: "Basic" },
    startingArtOrSpell: { kind: "martial-art", mastery: "Basic", rank: 1 },
    weaponProficiency: { basic: ["one weapon"], proficient: [], untrained: [], rank1WeaponOrToolPlus1PL: true },
    rank1WeaponOrTool: { plus1PL: true },
    travelingClothes: true, pack: true, crowns: 100, backgroundGrants: {},
    realmStart: { realmBonus: 1 },
    insight: 0
  };
}

// `CONFLICT_REGISTER` #4 Cultivation Family: Core Qi Peak +4 vs Codex Upper +3 @4 / Peak +4 @5; currently +4. `not invented`.
// `CONFLICT_REGISTER` #5 Martial Family: Core MF Peak +4 vs Codex/Body Upper@4/Peak@5 + household regimen. `not invented`.
export const CULTIVATION_FAMILY_TECHNIQUE_GRADE = "Spirit"; // spirit-grade cultivation technique
export const CULTIVATION_FAMILY_CULTIVATION_OR_RANK2_SPELL = true; // Ch.5 +Rank2 spell; `not invented`
export const MARTIAL_FAMILY_BODY_MANUAL_GRADE = "Spirit"; // `not invented`; `CONFLICT_REGISTER` #5
export const MARTIAL_FAMILY_HOUSEHOLD_REGIMEN = { physician: true, kitchen: true, normalSlotsCovered: 3 } as const; // Body Part IV; `not invented`

// Reincarnator random Rank-3 physique (Core Ch.5 d1d7; `CONFLICT_REGISTER` #6 Codex no-physique; `UNRESOLVED` owner).
export const REINCARNATOR_RANK3_PHYSIQUES = ["Fiend", "Spirit", "Cloud Dragon", "Battle Maniac", "Pure Yin", "Pure Yang", "Five Elements Spiritual Sea"] as const;
export function rollReincarnatorRank3Physique(randomInt: () => number): typeof REINCARNATOR_RANK3_PHYSIQUES[number] {
  const d7 = Math.max(1, Math.min(7, Math.floor(randomInt() * 7) + 1));
  return REINCARNATOR_RANK3_PHYSIQUES[d7 - 1];
}

// Apply starting kit from creation choices. `not invented`. 
export function applyStartingKit(input: {
  path?: "spirit" | "body"; backgroundIds?: string[]; ancestryIds?: string[];
  cultivationChoice?: string; spellChoice?: string; martialChoice?: string; startingWeapon?: string;
  realmBonus?: number; applied?: { heavenTechnique?: boolean; beastCompanion?: boolean; wealth?: string[]; hardshipRequired?: boolean };
}): StartingKit {
  const kit = baseStartingKit();
  const backgrounds = input.backgroundIds ?? [];
  const applied = input.applied ?? {};
  // realm start (`not invented`; `CONFLICT_REGISTER`)
  if (backgrounds.includes("outer-sect")) kit.realmStart.realmBonus = 2;
  if (backgrounds.includes("cultivation-family")) {
    kit.realmStart.spirit = "Qi Gathering Peak"; kit.realmStart.realmBonus = 4; // currently; `CONFLICT_REGISTER` #4
    kit.cultivationTechnique.grade = CULTIVATION_FAMILY_TECHNIQUE_GRADE;
    kit.startingArtOrSpell.rank = 2; // +Rank2 spell option; `not invented`
  }
  if (backgrounds.includes("martial-family")) {
    kit.realmStart.body = "Mortal Flesh Peak"; kit.realmStart.realmBonus = 4; // currently; `CONFLICT_REGISTER` #5
    kit.cultivationTechnique.grade = MARTIAL_FAMILY_BODY_MANUAL_GRADE;
    kit.backgroundGrants.householdPhysician = MARTIAL_FAMILY_HOUSEHOLD_REGIMEN.physician;
    kit.backgroundGrants.regimen = true;
  }
  if (input.path === "body") kit.realmStart.body = kit.realmStart.body ?? "Mortal Flesh Lower"; // body `not invented`
  if (applied.heavenTechnique) kit.cultivationTechnique.grade = "Heaven"; // `reincarnator` `CONFLICT_REGISTER` #6
  // art/spell
  if (input.cultivationChoice) kit.cultivationTechnique.description = input.cultivationChoice;
  if (input.spellChoice) kit.startingArtOrSpell = { kind: "spell", mastery: "Basic", rank: 1, name: input.spellChoice };
  else if (input.martialChoice) kit.startingArtOrSpell = { kind: "martial-art", mastery: "Basic", rank: 1, name: input.martialChoice };
  // weapon proficiency + rank1 +1
  kit.weaponProficiency.basic = input.startingWeapon ? [input.startingWeapon] : kit.weaponProficiency.basic;
  kit.rank1WeaponOrTool.name = input.startingWeapon;
  // wealth grants `not invented`; `CONFLICT_REGISTER` #8/#12
  for (const w of applied.wealth ?? []) kit.backgroundGrants.note = [...(kit.backgroundGrants.note ?? []), w];
  if (applied.beastCompanion) kit.backgroundGrants.beastCompanion = true;
  kit.realmStart.realmBonus = input.realmBonus ?? kit.realmStart.realmBonus;
  return kit;
}
