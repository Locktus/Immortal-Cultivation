import { ancestries, backgrounds, physiques, rank1Spells, startingMartialArts, type CoreAttribute, type TalentName } from "./character-creation.js";
import { rankedValueFromNumber, staminaRank, type RankedValue } from "./ranked-values.js";
import { applyStartingKit } from "./starting-kit.js";

export interface CharacterDraftData {
  ancestryIds: string[];
  backgroundIds: string[];
  physiqueIds: string[];
  statPoints: Record<CoreAttribute, number>;
  talentPoints: Partial<Record<TalentName, number>>;
  weaponSpecialty?: string;
  weaponTalentSteps?: number;
  path: "spirit" | "body";
  cultivationChoice?: string;
  techniqueChoice?: string;
  martialChoice?: string;
  spellChoice?: string;
  startingWeapon?: string;
}

export interface CharacterCreationValidation {
  valid: boolean;
  errors: string[];
  remainingCP: number;
  derived?: {
    strength: number;
    agility: number;
    willpower: number;
    stamina: number;
    physicalDamage: number;
    defense: number;
    attackSpeed: number;
    movementSpeed: number;
    spiritEnergyRank: number;
    spiritEnergy: number;
    spiritEnergyControl: number;
    soulDefense: number;
    soulStrength: number;
    soulTrack: number;
    talents: Record<TalentName, number>;
    rankedStats: Record<CoreAttribute, RankedValue>;
    // P2.1/P2.2 (C17) applied `special` + `claims` + `cpSpent` + `startingKit` + `realmBonus` + `lifespan`; `not invented`.
    applied: AppliedCharacterOptionEffects;
    claims: string[];
    specials: string[];
    cpSpent: number;
    remainingCP: number;
    realmBonus: number;
    lifespanBasic30: boolean;
    halfStaminaOnRest: boolean;
    sealedBodyPhysiques: boolean;
    chronicIllness: boolean;
    sealedStrength: boolean;
    weaponProficiency?: { basic: string[]; proficient?: string[]; weaponSpecialtySteps: number };
    startingKit?: import('./starting-kit.js').StartingKit;
  };
}

export interface AppliedCharacterOptionEffects {
  specials: string[];
  claims: string[];
  flatStamina: number;
  halfStaminaOnRest: boolean;
  sealedBodyPhysiques: boolean;
  chronicIllness: boolean;
  sealedStrength: boolean;
  spiritEnergyHalf: boolean;
  weaponTalentSteps: number;
  weaponChoice: boolean;
  weaponHalf: boolean;
  dcrX2Elements: string[];
  dcrX2Soul: boolean;
  dcrX2YinYang: boolean;
  soulImmunity: boolean;
  soulDamageX2: boolean;
  battleManiac: boolean;
  naturalDefense: boolean;
  earnedPhysique: string[];
  hardshipRequired: boolean;
  heavenTechnique: boolean;
  beastCompanion: boolean;
  civilian: boolean;
  lifespanBasic30: boolean;
  wealth: string[];
  affinities: string[];
}

function has(specials: string[], t: string) { return specials.includes(t); }

export function applyCharacterOptionEffects(
  selectedBackgrounds: Array<{ id: string; special?: string[] }>,
  selectedPhysiques: Array<{ id: string; special?: string[] }>
): AppliedCharacterOptionEffects {
  const all = [...selectedBackgrounds, ...selectedPhysiques];
  const specials = all.flatMap((o) => o.special ?? []);
  const chronicIllness = has(specials, "strength-set-1") || selectedBackgrounds.some((o) => o.id === "chronic-illness");
  return {
    specials,
    claims: [...specials],
    flatStamina: specials.filter((s) => s.startsWith("flat-stamina-")).reduce((n, s) => n + (Number(s.replace("flat-stamina-", "")) || 0), 0),
    halfStaminaOnRest: has(specials, "half-stamina-rest"),
    sealedBodyPhysiques: has(specials, "sealed-body-physiques"),
    chronicIllness,
    sealedStrength: has(specials, "strength-set-1"),
    spiritEnergyHalf: has(specials, "spirit-energy-half"),
    weaponTalentSteps: has(specials, "weapon-talent-2") ? 2 : has(specials, "weapon-talent-1") ? 1 : has(specials, "weapon-half") ? 0.5 : 0,
    weaponChoice: has(specials, "weapon-choice"),
    weaponHalf: has(specials, "weapon-half"),
    dcrX2Elements: specials.filter((s) => s.startsWith("dcr-x2-")).map((s) => s.replace("dcr-x2-", "")),
    dcrX2Soul: has(specials, "dcr-x2-soul"),
    dcrX2YinYang: has(specials, "dcr-x2-yin") || has(specials, "dcr-x2-yang"),
    soulImmunity: has(specials, "soul-immunity"),
    soulDamageX2: has(specials, "soul-damage-x2"),
    battleManiac: has(specials, "battle-maniac"),
    naturalDefense: has(specials, "natural-defense"),
    earnedPhysique: [],
    hardshipRequired: has(specials, "requires-hardship"),
    heavenTechnique: has(specials, "heaven-technique"),
    beastCompanion: has(specials, "beast-companion"),
    civilian: has(specials, "civilian") || selectedBackgrounds.some((o) => o.id === "civilian"),
    lifespanBasic30: has(specials, "basic-lifespan-30") || selectedBackgrounds.some((o) => o.id === "burden-of-debt"),
    wealth: specials.filter((s) => s.startsWith("wealth-")),
    affinities: specials.filter((s) => s.startsWith("affinity-"))
  };
}

function optionById<T extends { id: string }>(options: T[], ids: string[]): T[] {
  return ids.map((id) => options.find((option) => option.id === id)).filter((option): option is T => Boolean(option));
}

export function calculateCharacterCreation(data: CharacterDraftData): CharacterCreationValidation {
  const errors: string[] = [];
  const selectedAncestries = optionById(ancestries, data.ancestryIds);
  const selectedBackgrounds = optionById(backgrounds, data.backgroundIds);
  const selectedPhysiques = optionById(physiques, data.physiqueIds);

  if (selectedAncestries.length !== data.ancestryIds.length) errors.push("Ancestry selection is invalid.");
  if (selectedBackgrounds.length !== data.backgroundIds.length) errors.push("Background selection is invalid.");
  if (selectedPhysiques.length !== data.physiqueIds.length) errors.push("Physique selection is invalid.");
  if (selectedBackgrounds.some((option) => option.id === "civilian") && selectedBackgrounds.length > 1) {
    errors.push("Civilian cannot be combined with another Background.");
  }
  if (selectedBackgrounds.some((option) => option.id === "reincarnator") &&
      !selectedBackgrounds.some((option) => ["burden-of-debt", "hunted", "sworn-vow"].includes(option.id))) {
    errors.push("A Reincarnator must take at least one applicable Hardship.");
  }

  const statPoints = data.statPoints ?? { strength: 0, agility: 0, willpower: 0 };
  const statPointTotal = statPoints.strength + statPoints.agility + statPoints.willpower;
  if (statPointTotal > 3) errors.push("The 3-point free Stat budget cannot be exceeded.");
  else if (statPointTotal !== 3) errors.push("Exactly 3 free Stat Points must be allocated.");
  for (const attribute of ["strength", "agility", "willpower"] as CoreAttribute[]) {
    if (!Number.isInteger(statPoints[attribute]) || statPoints[attribute] < 0) {
      errors.push(`${attribute} Stat Points must be a non-negative integer.`);
    }
    if (2 + statPoints[attribute] > 5) errors.push(`${attribute} cannot exceed Rank 5 through free Stat Points.`);
  }

  const talentPoints = data.talentPoints ?? {};
  const talentPointTotal = Object.values(talentPoints).reduce((sum, points) => sum + (points ?? 0), 0);
  if (talentPointTotal > 3) errors.push("The 3-point free Talent budget cannot be exceeded.");
  else if (talentPointTotal !== 3) errors.push("Exactly 3 free Talent Points must be allocated.");
  for (const points of Object.values(talentPoints)) {
    if (!Number.isInteger(points) || points < 0) errors.push("Talent Points must be whole, non-negative values.");
  }
  for (const points of Object.values(talentPoints)) {
    if ((points ?? 0) > 2) errors.push("No Talent may exceed Superior through free Talent Points.");
  }

  const ancestryCost = selectedAncestries.reduce((sum, option) => sum + option.cost, 0);
  const backgroundCost = selectedBackgrounds.reduce((sum, option) => sum + option.cost, 0);
  const physiqueCost = selectedPhysiques.reduce((sum, option) => sum + option.cost, 0);
  const cpSpent = ancestryCost + backgroundCost + physiqueCost;
  const remainingCP = 5 - cpSpent;
  if (remainingCP < 0) errors.push("Character Points cannot go below zero.");

  const stats: Record<CoreAttribute, number> = {
    strength: 2 + statPoints.strength,
    agility: 2 + statPoints.agility,
    willpower: 2 + statPoints.willpower
  };

  for (const option of [...selectedBackgrounds, ...selectedPhysiques]) {
    for (const [attribute, delta] of Object.entries(option.effects ?? {})) {
      const key = attribute as CoreAttribute;
      if (option.id === "chronic-illness" && key === "strength") continue;
      stats[key] += delta as number;
    }
  }

  const applied = applyCharacterOptionEffects(selectedBackgrounds, selectedPhysiques);
  // `chronic-illness`: Strength set to 1, cannot be raised by ordinary means; sealed body physiques; half Stamina on rest.
  if (selectedBackgrounds.some((option) => option.id === "chronic-illness")) stats.strength = 1;

  const talentValues: Record<TalentName, number> = {
    artifactForging: 0, alchemy: 0, talisman: 0, martialArt: 0, spells: 0, movement: 0, cultivation: 0, comprehension: 0
  };
  for (const [talent, points] of Object.entries(talentPoints)) talentValues[talent as TalentName] += points ?? 0;
  for (const option of [...selectedBackgrounds, ...selectedPhysiques]) {
    for (const [talent, delta] of Object.entries(option.talentEffects ?? {})) talentValues[talent as TalentName] += delta as number;
  }
  for (const talent of Object.keys(talentValues) as TalentName[]) {
    if (talentValues[talent] > 3.5) errors.push(`${talent} exceeds the Supreme character-creation Talent ceiling.`);
  }

  if (data.weaponTalentSteps) {
    if (data.weaponTalentSteps < 0 || data.weaponTalentSteps > 2) errors.push("Weapon Specialty starts no higher than Superior.");
  }

  let realmBonus = 1;
  if (selectedBackgrounds.some((option) => option.id === "outer-sect")) realmBonus = 2;
  if (selectedBackgrounds.some((option) => option.id === "cultivation-family")) realmBonus = 4; // `CONFLICT_REGISTER` #4 Codex Upper/Peak; flagged
  if (selectedBackgrounds.some((option) => option.id === "martial-family")) realmBonus = 4; // `CONFLICT_REGISTER` #5; flagged
  if (applied.hardshipRequired && !selectedBackgrounds.some((o) => ["burden-of-debt", "hunted", "sworn-vow"].includes(o.id))) {
    errors.push("A Reincarnator must take at least one applicable Hardship.");
  }

  if (data.path !== "spirit" && data.path !== "body") errors.push("A cultivation path must be spirit or body.");
  if (!data.cultivationChoice?.trim()) errors.push("A starting cultivation technique or body manual is required.");

  if (data.spellChoice && !rank1Spells.includes(data.spellChoice)) errors.push("Spell choice is not an approved Rank 1 spell.");
  if (data.martialChoice && !startingMartialArts.includes(data.martialChoice) && data.martialChoice.trim() === "") {
    errors.push("Martial art choice is invalid.");
  }
  if (data.path === "spirit" && data.spellChoice === undefined && data.martialChoice === undefined) {
    errors.push("Spirit cultivation characters must select a starting spell or martial art.");
  }
  if (data.path === "body" && data.martialChoice === undefined) {
    errors.push("Body cultivation characters must select a starting martial art.");
  }

  const spiritEnergyHalf = applied.spiritEnergyHalf;
  const spiritEnergyRank = Math.floor(stats.willpower) + (spiritEnergyHalf ? 0.5 : 0);
  const rankedStats: Record<CoreAttribute, RankedValue> = {
    strength: rankedValueFromNumber(stats.strength),
    agility: rankedValueFromNumber(stats.agility),
    willpower: rankedValueFromNumber(stats.willpower)
  };
  const strengthRank = Math.floor(stats.strength);
  const strengthStaminaRank = staminaRank(rankedStats.strength);
  const agilityRank = Math.floor(stats.agility);
  const willpowerRank = Math.floor(stats.willpower);
  // P2.1: body ÃƒÆ’Ã¢â‚¬â€15; `flat-stamina-*`; `chronic-illness` sealed/half; Golden Body ÃƒÆ’Ã¢â‚¬â€30 = P7; `not invented`.
  const stamina = (data.path === "body" ? strengthStaminaRank * 15 : strengthStaminaRank * 10) + applied.flatStamina;
  const derived = {
    strength: stats.strength, agility: stats.agility, willpower: stats.willpower, stamina,
    physicalDamage: strengthRank, defense: strengthRank, attackSpeed: agilityRank, movementSpeed: agilityRank,
    spiritEnergyRank, spiritEnergy: Math.floor(spiritEnergyRank) * (5 + realmBonus),
    spiritEnergyControl: willpowerRank, soulDefense: willpowerRank, soulStrength: willpowerRank, soulTrack: willpowerRank * 10,
    talents: talentValues, rankedStats,
    applied, claims: applied.claims, specials: applied.specials, cpSpent, remainingCP, realmBonus,
    lifespanBasic30: applied.lifespanBasic30, halfStaminaOnRest: applied.halfStaminaOnRest,
    sealedBodyPhysiques: applied.sealedBodyPhysiques, chronicIllness: applied.chronicIllness, sealedStrength: applied.sealedStrength,
    weaponProficiency: {
      basic: data.startingWeapon ? [data.startingWeapon] : ["one weapon"], // Core Ch.5 Basic + Proficient w/ GM
      proficient: undefined, weaponSpecialtySteps: applied.weaponTalentSteps + (data.weaponTalentSteps ?? 0)
    },
    startingKit: applyStartingKit({ path: data.path, backgroundIds: data.backgroundIds, ancestryIds: data.ancestryIds, cultivationChoice: data.cultivationChoice, spellChoice: data.spellChoice, martialChoice: data.martialChoice, startingWeapon: data.startingWeapon, realmBonus, applied })
  };

  return { valid: errors.length === 0, errors, remainingCP, derived };
}
