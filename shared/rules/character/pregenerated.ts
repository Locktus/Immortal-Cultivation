// P2.9 â€” Core Rulebook Appendix C: six pregenerated cultivators (not invented; faithful to book). Importable.
// `not invented`. `CONFLICT_REGISTER` notes (e.g. `hunter`, `farmer`, `burden`, `hunted`). Realm etc. 

export interface PregeneratedCharacter {
  id: string; name: string; concept: string;
  build: { cpSpent: number; cpFromHardship?: number; ancestry: string[]; background: string[]; physique: string[]; physiqueRolled?: string };
  stats: { strength: number; agility: number; willpower: number };
  talents: Record<string, string>; realm: { name: string; stage: string; realmBonus: number; body?: string };
  derived: Record<string, number | string>; cultivation?: Record<string, unknown>; spells?: string[]; arts?: string[]; weapons?: string[]; equipment?: string[]; wealth?: string; notes?: string[]; crafting?: Record<string, unknown>;
}

export const APPENDIX_C_PREGENERATED: PregeneratedCharacter[] = [
  {
    id: "lin-yue", name: "Lin Yue, the Library Orphan",
    concept: "Orphan scholar; temple-library child; known Teiga.",
    build: { cpSpent: 5, ancestry: ["Human Ancestor"], background: ["Orphan", "Scholar"], physique: ["Spirit", "Wood Spiritual Sea"] },
    stats: { strength: 1.5, agility: 2.5, willpower: 5.5 },
    talents: { cultivation: "Superior", comprehension: "Average +Â½", spells: "Average", others: "Inferior" },
    realm: { name: "Qi Gathering", stage: "Lower", realmBonus: 1 },
    derived: { stamina: 10, se: 30, spiritEnergyControl: 5, soulDefense: 5, soulStrength: 5 },
    cultivation: { technique: "Mortal-grade wood breathing method", base: 2, dcr: 40 },
    spells: ["Vine Snare (Rank 1 +1)"], equipment: ["walking staff (Rank 1)", "100 crowns"], notes: ["fragile in a fight; combination magic"]
  },
  {
    id: "teiga", name: "Teiga, the Iron Boy",
    concept: "Village strongman; red eyes; body cultivator.",
    build: { cpSpent: 5, ancestry: ["Human Ancestor"], background: ["Farmer"], physique: ["Fiend", "Bull Strength"] },
    stats: { strength: 5.5, agility: 3, willpower: 2 },
    talents: { martialArt: "Supreme", cultivation: "Average", others: "Inferior" },
    realm: { name: "Mortal Flesh", stage: "Lower", realmBonus: 1, body: "body cultivator" },
    derived: { stamina: 75, physicalDamage: 5, defense: 5, se: 12 },
    arts: ["Stone Breaker Fist (Mortal +1)"], equipment: ["fists", "100 crowns"], notes: ["strongest fighter; Fiend aura"]
  },
  {
    id: "han-roushui", name: "Han Roushui, Last of the Still Lake",
    concept: "Last of destroyed water clan; Still Lake Breathing Canon.",
    build: { cpSpent: 5, ancestry: ["Human Ancestor"], background: ["Cultivation Family"], physique: ["Water Spiritual Sea"] },
    stats: { strength: 3, agility: 2, willpower: 4 },
    talents: { cultivation: "Average", comprehension: "Average", spells: "Average", others: "Inferior" },
    realm: { name: "Qi Gathering", stage: "Peak", realmBonus: 4 },
    derived: { stamina: 30, se: 36, spiritEnergyControl: 4, soulDefense: 4, soulStrength: 4 },
    cultivation: { technique: "Still Lake Breathing Canon", grade: "Spirit", element: "Water", base: 4, ceiling: "Nascent Soul Peak", combatBonus: 2, dcr: 32 },
    spells: ["Frost Lance (Rank 2 +2)"], equipment: ["traveling staff", "100 crowns"], notes: ["Exhausted at start; SE half"]
  },
  {
    id: "gu-wen", name: "Gu Wen, the Borrowed Life",
    concept: "Debt-slave with reincarnated sword-master memories.",
    build: { cpSpent: 9, cpFromHardship: 4, ancestry: ["Human Ancestor"], background: ["Reincarnator", "Burden of Debt", "Hunter", "Outlaw"], physique: ["Fiend", "Bull Strength"], physiqueRolled: "Fiend" },
    stats: { strength: 2, agility: 3.5, willpower: 3 },
    talents: { comprehension: "Superior", cultivation: "Average", martialArt: "Average", others: "Inferior" },
    realm: { name: "Qi Gathering", stage: "Lower", realmBonus: 1 },
    derived: { stamina: 20, se: 18, spiritEnergyControl: 3, soulDefense: 3, soulStrength: 3 },
    cultivation: { technique: "Nine Autumns Returning Sutra", grade: "Heaven", element: "Metal", base: 10, ceiling: "Enlightenment Peak", dcr: 60, stageAbility: "Autumn Edge" },
    equipment: ["stolen mining pick (Rank 1)"], wealth: "none", notes: ["30-year mortal lifespanâ†’100; weak-point each round; `CONFLICT_REGISTER` #6/#8"]
  },
  {
    id: "shen-yao", name: "Shen Yao, the Mountain Huntress",
    concept: "Monster hunter; dormant beast blood.",
    build: { cpSpent: 5, ancestry: ["Demon Ancestor"], background: ["Hunter"], physique: ["Agile Cat"] }, // `CONFLICT_REGISTER` #3 `hunter`
    stats: { strength: 2, agility: 5.5, willpower: 3 },
    talents: { bowSpecialty: "Average", martialArt: "Average", cultivation: "Average", others: "Inferior" },
    realm: { name: "Qi Gathering", stage: "Lower", realmBonus: 1 },
    derived: { stamina: 20, se: 18, attackSpeed: 5, movementSpeed: 5 },
    weapons: ["Rank 1 hunting bow +1 at Proficient +1; 15 arrows"], cultivation: { technique: "Mortal-grade hunter's breathing method", base: 2 }, arts: ["one Mortal archery art"], equipment: ["hunting knife", "100 crowns"], notes: ["Demon blood awakens; 3 Attack Speed ranks ahead; 2d20 add"]
  },
  {
    id: "mei-zhao", name: "Mei Zhao, the Heiress at the Forge",
    concept: "Merchant-craftsman guild heiress; convoy.",
    build: { cpSpent: 5, ancestry: ["Human Ancestor"], background: ["Golden Spoon", "Artisan's Apprentice"], physique: [] },
    stats: { strength: 3, agility: 2, willpower: 4 },
    talents: { artifactForging: "Superior", comprehension: "Average", cultivation: "Inferior", others: "Inferior" },
    realm: { name: "Qi Gathering", stage: "Lower", realmBonus: 1 },
    derived: { stamina: 30, se: 24, spiritEnergyControl: 4 },
    cultivation: { technique: "Mortal-grade method", base: 2, dcr: 8 }, crafting: { artifactForgingRank: 1, blueprints: true, kit: "portable forging kit" },
    equipment: ["smith's hammer", "three wagons", "four mortal guards"], wealth: "5 Mid-Grade (5000 crowns) + 100", notes: ["Crafting +6; richest; weakest cultivator"]
  }
];

export const APPENDIX_C_PREGENERATED_NAMES = APPENDIX_C_PREGENERATED.map((p) => p.name);
