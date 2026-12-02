export type CoreAttribute = "strength" | "agility" | "willpower";
export type TalentName =
  | "artifactForging"
  | "alchemy"
  | "talisman"
  | "martialArt"
  | "spells"
  | "movement"
  | "cultivation"
  | "comprehension";

export interface CharacterOption {
  id: string;
  name: string;
  cost: number;
  description: string;
  source: "Cultivator's Codex";
  effects?: Partial<Record<CoreAttribute, number>>;
  talentEffects?: Partial<Record<TalentName, number>>;
  special?: string[];
  restriction?: "none";
}

export const ancestries: CharacterOption[] = [
  { id: "human", name: "Human Ancestor", cost: 0, description: "Ordinary lineage with no inherited traits or burdens.", source: "Cultivator's Codex" },
  { id: "demon", name: "Demon Ancestor", cost: 3, description: "A bloodline that awakens spirit-source sense and later guardian instincts.", source: "Cultivator's Codex" },
  { id: "mythical-beast", name: "Mythical Beast Ancestor", cost: 3, description: "An open-choice beast bloodline whose transformation unfolds through awakenings.", source: "Cultivator's Codex" },
  { id: "immortal", name: "Immortal Ancestor", cost: 5, description: "A long ancestral story with luck, Insight opportunities, and cultivation talent gains.", source: "Cultivator's Codex" }
];

export const backgrounds: CharacterOption[] = [
  { id: "burden-of-debt", name: "Burden of Debt", cost: -3, description: "A returned CP hardship tied to creditors and bonded labor.", source: "Cultivator's Codex", effects: { strength: -1, agility: -1, willpower: -1 }, special: ["debt", "basic-lifespan-30"] },
  { id: "hunted", name: "Hunted", cost: -1, description: "A powerful pursuer brings a personal vendetta into the story.", source: "Cultivator's Codex", special: ["hunted"] },
  { id: "chronic-illness", name: "Chronic Illness", cost: -2, description: "Strength is fixed at 1 and cannot be raised by ordinary means.", source: "Cultivator's Codex", effects: { strength: -1 }, special: ["strength-set-1", "sealed-body-physiques", "half-stamina-rest"] },
  { id: "sworn-vow", name: "Sworn Vow", cost: -1, description: "An oath agreed with the GM that carries heavenly punishment if broken.", source: "Cultivator's Codex", special: ["sworn-vow"] },
  { id: "civilian", name: "Civilian", cost: 0, description: "A regular mortal family with no special effects or claim.", source: "Cultivator's Codex", special: ["civilian"] },
  { id: "orphan", name: "Orphan", cost: 0, description: "Self-reliance born from abandonment.", source: "Cultivator's Codex", effects: { strength: -0.5, agility: -0.5, willpower: 1 } },
  { id: "farmer", name: "Farmer", cost: 1, description: "Labor and farming knowledge.", source: "Cultivator's Codex", effects: { strength: 0.5 } },
  { id: "hunter", name: "Hunter", cost: 1, description: "Tracking and wilderness survival.", source: "Cultivator's Codex", effects: { agility: 0.5 } },
  { id: "scholar", name: "Scholar", cost: 1, description: "Knowledge and local history.", source: "Cultivator's Codex", talentEffects: { comprehension: 0.5 } },
  { id: "small-merchant", name: "Small Merchant Family", cost: 1, description: "Ledgers, caravans, and 3 Low-Grade spirit stones.", source: "Cultivator's Codex", special: ["wealth-3-low"] },
  { id: "veteran", name: "Veteran", cost: 1, description: "War experience and a half-rank weapon talent for one weapon.", source: "Cultivator's Codex", special: ["weapon-half"] },
  { id: "temple-acolyte", name: "Temple Acolyte", cost: 1, description: "Temple rites and spirit lore.", source: "Cultivator's Codex", effects: { willpower: 0.5 } },
  { id: "outlaw", name: "Outlaw", cost: 1, description: "Underworld contacts and the ability to move unseen.", source: "Cultivator's Codex", effects: { agility: 0.5 } },
  { id: "herbalist-child", name: "Herbalist's Child", cost: 1, description: "Herbal knowledge and Alchemy Talent.", source: "Cultivator's Codex", talentEffects: { alchemy: 0.5 } },
  { id: "artisan-apprentice", name: "Artisan's Apprentice", cost: 2, description: "Artifact Forging Talent and three Mortal-grade blueprints.", source: "Cultivator's Codex", talentEffects: { artifactForging: 1 } },
  { id: "beast-tamer", name: "Beast Tamer", cost: 2, description: "A loyal Rank 2 beast companion.", source: "Cultivator's Codex", special: ["beast-companion"] },
  { id: "outer-sect", name: "Outer Sect Disciple", cost: 3, description: "Qi Gathering Middle, an extra Mortal technique, and talent gains.", source: "Cultivator's Codex", talentEffects: { comprehension: 0.5, cultivation: 0.5 }, special: ["realm-middle", "extra-mortal-technique"] },
  { id: "noble", name: "Noble", cost: 2, description: "A household, retainers, influence, and 5 Low-Grade spirit stones.", source: "Cultivator's Codex", special: ["wealth-5-low"] },
  { id: "silver-spoon", name: "Silver Spoon", cost: 2, description: "A family network and 10 Low-Grade spirit stones.", source: "Cultivator's Codex", special: ["wealth-10-low"] },
  { id: "golden-spoon", name: "Golden Spoon", cost: 3, description: "A larger family network and 5 Mid-Grade spirit stones.", source: "Cultivator's Codex", special: ["wealth-5-mid"] },
  { id: "cultivation-family", name: "Cultivation Family", cost: 4, description: "A Spirit cultivation technique and Qi Gathering Peak.", source: "Cultivator's Codex", special: ["realm-qi-peak", "spirit-technique"] },
  { id: "martial-family", name: "Martial Family", cost: 4, description: "A Spirit body manual and Mortal Flesh Peak.", source: "Cultivator's Codex", special: ["realm-body-peak", "spirit-body-manual"] },
  { id: "reincarnator", name: "Reincarnator", cost: 5, description: "A unique Heaven-grade cultivation technique and a past-life plot thread.", source: "Cultivator's Codex", special: ["heaven-technique", "requires-hardship"] }
];

export const physiques: CharacterOption[] = [
  { id: "bull-strength", name: "Bull Strength Physique", cost: 1, description: "Strength +½.", source: "Cultivator's Codex", effects: { strength: 0.5 } },
  { id: "agile-cat", name: "Agile Cat Physique", cost: 1, description: "Agility +½.", source: "Cultivator's Codex", effects: { agility: 0.5 } },
  { id: "naturally-large-meridians", name: "Naturally Large Meridians", cost: 1, description: "Spirit Energy Rank +½ without raising the SE pool.", source: "Cultivator's Codex", special: ["spirit-energy-half"] },
  { id: "fire-sea", name: "Fire Spiritual Sea", cost: 1, description: "No negative penalties for learning fire techniques.", source: "Cultivator's Codex", special: ["affinity-fire"] },
  { id: "water-sea", name: "Water Spiritual Sea", cost: 1, description: "No negative penalties for learning water techniques.", source: "Cultivator's Codex", special: ["affinity-water"] },
  { id: "earth-sea", name: "Earth Spiritual Sea", cost: 1, description: "No negative penalties for learning earth techniques.", source: "Cultivator's Codex", special: ["affinity-earth"] },
  { id: "wood-sea", name: "Wood Spiritual Sea", cost: 1, description: "No negative penalties for learning wood techniques.", source: "Cultivator's Codex", special: ["affinity-wood"] },
  { id: "metal-sea", name: "Metal Spiritual Sea", cost: 1, description: "No negative penalties for learning metal techniques.", source: "Cultivator's Codex", special: ["affinity-metal"] },
  { id: "weapon-heart", name: "Weapon Heart", cost: 2, description: "Chosen Weapon Talent +1.", source: "Cultivator's Codex", special: ["weapon-choice", "weapon-talent-1"] },
  { id: "lightning-sea", name: "Lightning Spiritual Sea", cost: 2, description: "No negative penalties for learning lightning techniques.", source: "Cultivator's Codex", special: ["affinity-lightning"] },
  { id: "raging-beast", name: "Raging Beast Physique", cost: 2, description: "Strength +1.", source: "Cultivator's Codex", effects: { strength: 1 } },
  { id: "swift-feet", name: "Swift Feet Physique", cost: 2, description: "Agility +1.", source: "Cultivator's Codex", effects: { agility: 1 } },
  { id: "connate-sea", name: "Connate Spiritual Sea", cost: 2, description: "Willpower +1.", source: "Cultivator's Codex", effects: { willpower: 1 } },
  { id: "ice-wind-poison-sea", name: "Ice, Wind and Poison Spiritual Sea", cost: 2, description: "No negative penalties for Ice, Wind, or Poison techniques.", source: "Cultivator's Codex", special: ["affinity-ice", "affinity-wind", "affinity-poison"] },
  { id: "fiend", name: "Fiend Physique", cost: 3, description: "Martial Art Talent +1 and Strength +½.", source: "Cultivator's Codex", effects: { strength: 0.5 }, talentEffects: { martialArt: 1 } },
  { id: "spirit", name: "Spirit Physique", cost: 3, description: "Cultivation Talent +1 and Willpower +½.", source: "Cultivator's Codex", effects: { willpower: 0.5 }, talentEffects: { cultivation: 1 } },
  { id: "cloud-dragon", name: "Cloud Dragon Physique", cost: 3, description: "Movement Talent +1 and Agility +½.", source: "Cultivator's Codex", effects: { agility: 0.5 }, talentEffects: { movement: 1 } },
  { id: "battle-maniac", name: "Battle Maniac Physique", cost: 3, description: "Insight after victories and body cultivation XP growth.", source: "Cultivator's Codex", special: ["battle-maniac"] },
  { id: "pure-yin", name: "Pure Yin Physique", cost: 3, description: "DCR ×2 while primordial yin remains intact.", source: "Cultivator's Codex", special: ["dcr-x2-yin"] },
  { id: "pure-yang", name: "Pure Yang Physique", cost: 3, description: "DCR ×2 while primordial yang remains intact.", source: "Cultivator's Codex", special: ["dcr-x2-yang"] },
  { id: "five-elements", name: "Five Elements Spiritual Sea", cost: 3, description: "No penalties for Wood, Fire, Earth, Metal, and Water techniques.", source: "Cultivator's Codex", special: ["affinity-five-elements"] },
  { id: "void-spirit-sea", name: "Void and Spirit Spiritual Sea", cost: 3, description: "No negative penalties for a named void or spirit element.", source: "Cultivator's Codex", special: ["affinity-void", "affinity-spirit"] },
  { id: "flame-lord", name: "Flame Lord Physique", cost: 4, description: "Fire DCR ×2 and fire PL ×1.3.", source: "Cultivator's Codex", special: ["dcr-x2-fire", "pl-x1.3-fire", "fire-resistance-half"] },
  { id: "water-lord", name: "Water Lord Physique", cost: 4, description: "Water DCR ×2 and water PL ×1.3.", source: "Cultivator's Codex", special: ["dcr-x2-water", "pl-x1.3-water", "water-resistance-half"] },
  { id: "earth-lord", name: "Earth Lord Physique", cost: 4, description: "Earth DCR ×2, earth PL ×1.3, physical damage resistance.", source: "Cultivator's Codex", special: ["dcr-x2-earth", "pl-x1.3-earth", "physical-resistance-half"] },
  { id: "nature-lord", name: "Nature Lord Physique", cost: 4, description: "Wood DCR ×2 and wood PL ×1.3.", source: "Cultivator's Codex", special: ["dcr-x2-wood", "pl-x1.3-wood"] },
  { id: "metal-lord", name: "Metal Lord Physique", cost: 4, description: "Metal DCR ×2, metal PL ×1.3, weapon attack resistance.", source: "Cultivator's Codex", special: ["dcr-x2-metal", "pl-x1.3-metal", "weapon-resistance-half"] },
  { id: "spirit-lord", name: "Spirit Lord Physique", cost: 4, description: "Cultivation Talent +1 and Willpower +1.", source: "Cultivator's Codex", effects: { willpower: 1 }, talentEffects: { cultivation: 1 } },
  { id: "fiend-lord", name: "Fiend Lord Physique", cost: 4, description: "Strength +1 and Martial Art Talent +1.", source: "Cultivator's Codex", effects: { strength: 1 }, talentEffects: { martialArt: 1 } },
  { id: "wind-lord", name: "Wind Lord Physique", cost: 4, description: "Agility +1 and Movement Talent +1.", source: "Cultivator's Codex", effects: { agility: 1 }, talentEffects: { movement: 1 } },
  { id: "lightning-lord", name: "Lightning Lord Physique", cost: 5, description: "Lightning DCR ×2 and lightning PL ×1.3.", source: "Cultivator's Codex", special: ["dcr-x2-lightning", "pl-x1.3-lightning"] },
  { id: "weapon-will", name: "Weapon Will Physique", cost: 5, description: "Chosen Weapon Talent +2.", source: "Cultivator's Codex", special: ["weapon-choice", "weapon-talent-2"] },
  { id: "tyrant-king", name: "Tyrant King Physique", cost: 5, description: "Martial Art Talent +2 and Strength +1.", source: "Cultivator's Codex", effects: { strength: 1 }, talentEffects: { martialArt: 2 } },
  { id: "swift-king", name: "Swift King Physique", cost: 5, description: "Movement Talent +2 and Agility +1.", source: "Cultivator's Codex", effects: { agility: 1 }, talentEffects: { movement: 2 } },
  { id: "spirit-king", name: "Spirit King Physique", cost: 5, description: "Cultivation Talent +2 and Willpower +1.", source: "Cultivator's Codex", effects: { willpower: 1 }, talentEffects: { cultivation: 2 } },
  { id: "conflagrated-knowledge-sea", name: "Conflagrated Knowledge Sea", cost: 5, description: "Soul immunity and multiplied soul cultivation and damage.", source: "Cultivator's Codex", special: ["soul-immunity", "dcr-x2-soul", "soul-damage-x2"] }
];

export const rank1Spells = [
  "Spirit Bolt", "Spirit Palm", "Fire Bolt", "Fire Blast", "Flame Control",
  "Water Ball", "Control Water", "Chilling Bolt", "Lightning Bolt", "Mud Ball",
  "Breeze", "Rejuvenate", "Dispel Curse", "Blindness"
];

export const startingMartialArts = ["Stone Breaker Fist", "Ionic Punch", "Immovable Royal Fist"];
