// P1.12 â€” Canonical `claims[]` + effects model (C17; Cultivator's Codex "Using Your Claims"; Core Ch.4/5/8/12/16; Body; nothing invented).
// A claim is a fiction-first argument, not a guarantee; player argues, GM rules smallest modifier; `hardRule` vs `GM`-adjudicated; recorded.

export const CLAIM_EFFECT_KINDS = [
  // numeric stat/talent
  "stat", "talent", "half", "overflow", "realm", "realmBonus", "se", "spiritEnergyRank", "spiritEnergyControl",
  "stamina", "staminaMax", "flatStamina", "soul", "soulDefense", "soulStrength", "physicalDamage", "defense",
  "attackSpeed", "movementSpeed", "movementTalent", "martialArtTalent", "cultivationTalent", "comprehensionTalent",
  "weaponTalent", "weaponSpecialty", "alchemyTalent", "artifactForgingTalent", "talismanTalent", "spellsTalent",
  // cultivation
  "DCR", "dcrMultiplier", "materialModifier", "opportunity", "realmCeiling", "techniqueBase", "mastery", "martialArt",
  "cultivation", "dual", "pureYinYang", "goldenCore", "vitalEnergy", "vitalRank", "hollowed",
  // combat / PL
  "PL", "plMultiplier", "plFlat", "comboSynergy", "elementalResistance", "element-resistance", "elementalMultiplier", "techniqueCounter",
  "naturalDefense", "natural-defense", "soulImmunity", "soul-immunity", "soulDamage", "armorPenetration", "pressure", "advantage", "weakPoint",
  // rest / recovery
  "rest", "exhaustion", "halfStaminaOnRest", "chronicIllness", "sealedBodyPhysique", "sealedStrength",
  // other
  "lifespan", "sealed", "insight", "awakening", "earnedPhysique", "earned-physique", "physiqueEvolution", "horde", "claim", "condition",
  "UNRESOLVED", "GM_RULING", "HOUSE_RULE"
] as const;
export type ClaimEffectKind = (typeof CLAIM_EFFECT_KINDS)[number] | string;

export interface ClaimEffect {
  kind: ClaimEffectKind;
  target?: string; // stat/talent/weapon/element/... 
  value?: number; // half=0.5; multiplier; etc; `not invented`
  text?: string;
}

export type ClaimHardRule = boolean; // hard rule vs `GM-adjudicated` (Codex: claim is fiction-first; `not a guarantee`)
export type ClaimAdjudication = "HARD_RULE" | "GM_ADJUDICATED" | "CLAIM_ONLY"; // `not invented`

export interface Claim {
  id: string;
  text: string; // description is mechanics
  hardRule?: ClaimHardRule;
  adjudication?: ClaimAdjudication;
  effects?: ClaimEffect[];
  restrictions?: string[];
  source?: string; // Codex/Core/Body/Pavilion; `not invented`
  conditions?: string[]; // when claim can be invoked; `GM honors in proportion to situation`
}

// `special` tags in current `CharacterOption` (C17) map to `claims[]` + effects; nothing silently inert. `UNRESOLVED` until applied.
