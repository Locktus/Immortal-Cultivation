// P1.10 — Canonical `rollType` registry (docs/game_rules/DICE_AND_ROLL_SPECIFICATION "structured roll type registry";
// Core Rulebook Ch.2/3/9/10/12/13/14; nothing invented). Currently implemented: `core-roll` + `combat-clash`;
// P3.1-P3.9 implemented; remaining = planned `UNRESOLVED` structure, NOT invented mechanics.

export const ROLL_TYPE_REGISTRY = {
  "core-roll": { name: "Core Roll", status: "IMPLEMENTED", calculation: "1d20 + stat + ½ + Realm Bonus + Talent + other vs DN", source: "Core Rulebook Ch.2/4" },
  "combat-clash": { name: "Power Level Clash", status: "IMPLEMENTED", calculation: "PL pipeline + speed dice + margin + damage", source: "Core Rulebook Ch.12" },
  contested: { name: "Contested Roll", status: "IMPLEMENTED", calculation: "both roll; tie→higher realm→defender", source: "Core Rulebook Ch.2" },
  resolve: { name: "Resolve Roll", status: "IMPLEMENTED", calculation: "Willpower+Realm vs DN 8/12/16/20", source: "Core Rulebook Ch.2" },
  assisted: { name: "Assisted Roll", status: "IMPLEMENTED", calculation: "+1/helper max3 or Advantage", source: "Core Rulebook Ch.2" },
  group: { name: "Group Roll", status: "IMPLEMENTED", calculation: "≥half; Complication→group", source: "Core Rulebook Ch.2" },
  learning: { name: "Learning Roll", status: "PLANNED", calculation: "d20 + talent + Comprehension vs DN; no cost on fail", source: "Core Rulebook Ch.7/9/10/11" },
  crafting: { name: "Crafting Roll", status: "PLANNED", calculation: "d20 + crafting talent + stat + Realm vs grade DN", source: "Core Rulebook Ch.3/14" },
  "cultivation-check": { name: "Cultivation Check", status: "IMPLEMENTED", calculation: "Willpower+Realm+Cultivation vs DN", source: "Core Rulebook Ch.3/8" },
  breakthrough: { name: "Breakthrough", status: "IMPLEMENTED", calculation: "XP toll + tribulation + GM approval", source: "Core Rulebook Ch.6/7" },
  tribulation: { name: "Tribulation", status: "IMPLEMENTED", calculation: "narrative test + dice; not invented", source: "Core Rulebook Ch.6/7; Body" },
  "mind-scattering": { name: "Mind Scattering rebuilding", status: "IMPLEMENTED", calculation: "prepared/uncertain/reckless; Willpower DN 12/14/16/18; −2/prep", source: "Body Cultivator Manual" },
  "material-check": { name: "Material/Required-Effect check", status: "IMPLEMENTED", calculation: "Alchemy/Medicine check; grade; backlash", source: "Body Cultivator Manual" },
  initiative: { name: "Initiative", status: "PLANNED", calculation: "d20 + Agility + Realm Bonus; tie Agility→realm; +2/realm", source: "Core Rulebook Ch.12" },
  "weak-point": { name: "Weak Point call", status: "IMPLEMENTED", calculation: "Willpower+Realm+Comprehension DN12; degree→+2/3/4/−2 cap4", source: "Core Rulebook Ch.12" },
  rescue: { name: "Rescue", status: "PLANNED", calculation: "Strength+Realm DN12/16", source: "Core Rulebook Ch.12" },
  "horde-lever": { name: "Horde lever", status: "IMPLEMENTED", calculation: "Core Roll + scale + DN; 5 levers", source: "Core Rulebook Ch.13" },
  "spell-combination": { name: "Spell combination", status: "IMPLEMENTED", calculation: "DN16-24; double SE; +2-4 PL; degrees", source: "Core Rulebook Ch.10" },
  rest: { name: "Rest", status: "IMPLEMENTED", calculation: "short/long recovery", source: "Core Rulebook Ch.3; Body" },
  "roll:submit": { name: "Socket roll", status: "IMPLEMENTED-ALIAS", source: "C23" }
} as const;

export type RollTypeId = keyof typeof ROLL_TYPE_REGISTRY;
export const CURRENT_ROLL_TYPES = ["core-roll", "combat-clash", "contested", "assisted", "group", "resolve", "weak-point", "horde-lever", "spell-combination", "cultivation-check", "breakthrough", "tribulation", "mind-scattering", "material-check", "rest"] as const; // P3
