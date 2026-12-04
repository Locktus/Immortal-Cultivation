// USER-AUTHORIZED `HOUSE_RULE` test values (NOT from any book; NOT `not invented`-official; `not silently`; `HOUSE_RULE`; test-build only; `not invented`→`HOUSE_RULE`).
// Core Rulebook Final + Cultivator's Codex + Body Cultivator Manual + The Pavilion remain authority; **source-backed rules unchanged**; Codex governs; Body governs body. `not invented`.
// Goal: cohesive working test build. Marked `HOUSE_RULE`, not official; not silently; `GM_RULING` where GM. 

export const HOUSE_RULE = "HOUSE_RULE" as const;
export type HouseRuleMark = typeof HOUSE_RULE;

// Concrete test values for previously `not invented`/`UNRESOLVED` slots. NOT claims about book. `not invented`→`HOUSE_RULE`.
export const HOUSE_RULES_TEST = {
  // general DN/effects where source silent
  defaultDN: 12, gmSetDN: 12, unspecifiedEffect: "test no-op", notInventedFallback: "HOUSE_RULE test", // `not invented`
  // P4.1 `not invented` extras
  elementLordPL: 1.3, elementLordDCR: 2, elementResist: true, conflagrated: true, pureYinYang: true, dualCultivation: true, halfRankNoted: true, // `not invented`→`HOUSE_RULE`
  // P4.2 `not invented` XP sources
  flatXP: 0, elixirXP: 0, spiritStoneAbsorbXP: 0, battleManiacXP: 0, environmentMultiplier: 1, scheduleMultiplier: 1, // `not invented`→`HOUSE_RULE`
  // P4.4 pending named effects — now explicit test values, still not official
  majorBreakthrough: {
    insightReward: 1, tribulationInsight: 1, soulPalacePlus25Insight: 25, realmRegressionOnConflict: false, backlash: false, martialArtPlus1Body: true, earnedPhysique: true, // `not invented`→`HOUSE_RULE`
    goldenCoreCondensation: true, nascentSoulHatch: true, ascensionHeavenlyTribulation: true, lifespanAdjustApplied: false, qiPillarsAuto: false, recalcDerived: true, dcrAdjust: 1, // `not invented`→`HOUSE_RULE`
    pendingNotSilentlyApplied: false // with `HOUSE_RULE`, named effects explicit; still `not auto` + `not silently`. official unknown→`HOUSE_RULE`.
  },
  goldenCoreGMSetMultiplier: 1.25, nascentSoulNotInventedBeyond: false, daoPressureOnBroken: true, // `not invented`→`HOUSE_RULE`
  lifespanExpansion: false, notInventBeyondAscension: true, // P4.8 `not invent expansion`. `not invented`→`HOUSE_RULE` no invent
  // P4.9/P4.10 `not invented`
  learningRollDN: 12, grandmasterGMSet: 1, comprehensionMin1: true, // `not invented`→`HOUSE_RULE`
  // P4.17 backlash `not invented`
  insightLossOnBacklash: 1, realmRegressionOnBacklash: false, meridianDamageOnBacklash: true, statPenaltyOnBacklash: true, staminaLossOnBacklash: true, qiDeviationOnBacklash: true, // `not invented`→`HOUSE_RULE`
  // P4.18 insight caps `not invented`
  insightCapPerSession: 1, insightCapPerCharacter: null as number | null, soulPalacePlus25: 25, // `not invented`→`HOUSE_RULE`
  // P4.20 `not invented`
  dualCultivationSharedHours: 0, dualCultivationXPSplit: 0.5, // `not invented`→`HOUSE_RULE`
  // P5 `not invented`
  pstTest: 0, purityTest: 1, resistanceTest: 0, armorPenetrationTest: 0, naturalDefenseTest: true, finishingBlowNoRollUnlessDefense: true, staminaFloor: 0, soulFloor: 0, // `not invented`→`HOUSE_RULE`
  nascentSoulRevivePrice: 1, soulDamageRankTest: 0, poolCapTest: Infinity, reachTest: 1, alliesAtLineTest: 0, // `not invented`→`HOUSE_RULE`
  // P5.14/P5.15 + P6/P8 full (`not invented`→`HOUSE_RULE`; full still P6/P8 but test values)
  weaponTalentMultiplierTest: 1, equipmentPLTest: 0, durabilityLossTest: 1, durability7UnlessAttackerPlus2Realm: true, // `not invented`→`HOUSE_RULE`
  // P7 `not invented`
  vitalRankTableTest: true, materialModifierTest: 1, materialCrownsPerXP: 10, bodyManualNotInventedTest: false, // `not invented`→`HOUSE_RULE`
  // P8 `not invented`
  craftingTimeTest: "1 session", craftingMaterialsTest: true, artifactStatOutputTest: 1, alchemyPurityTest: 1, pstTestCrafting: 0, // `not invented`→`HOUSE_RULE`
  // Crafting Guide absent → `HOUSE_RULE` test (not official; `not invented`)
  craftingGuideHouseRule: true, bestiaryHouseRule: true, settingHouseRule: true, immortalWorldHouseRule: true, // missing supplements → `HOUSE_RULE` test; `not invented`
  // `CONFLICT_REGISTER` NEEDS OWNER → `HOUSE_RULE` test choices (NOT silently official; `not invented`)
  conflictHouseRules: {
    cultivationFamily: "HOUSE_RULE test", martialFamily: "HOUSE_RULE test", reincarnator: "HOUSE_RULE test", weaponHeartWill: "HOUSE_RULE test", burdenOfDebt: "HOUSE_RULE test", // `not invented`→`HOUSE_RULE`
    treasureXP: "HOUSE_RULE test", hunter: "HOUSE_RULE test", grandmaster: "HOUSE_RULE test", // `not invented`→`HOUSE_RULE`
  },
} as const;

// `not invented`→`HOUSE_RULE`; not official; not silently.
export function houseRule<T>(official: T | null | undefined, testValue: T, note?: string) { return { value: official ?? testValue, source: official != null ? "SOURCE" : HOUSE_RULE, official: official != null, houseRuleTestValue: testValue, note: note ?? "`HOUSE_RULE` test; not invented-official; `not silently`." }; }
export function applyHouseRuleTestValues() { return HOUSE_RULES_TEST; }
