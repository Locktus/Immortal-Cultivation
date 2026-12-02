import { describe, expect, it } from "vitest";
import { calculateCharacterCreation } from "./character-calculations.js";

describe("verified character creation calculations", () => {
  it("matches the Lin Yue worked example", () => {
    const result = calculateCharacterCreation({
      ancestryIds: ["human"],
      backgroundIds: ["orphan", "scholar"],
      physiqueIds: ["spirit", "wood-sea"],
      statPoints: { strength: 0, agility: 1, willpower: 2 },
      talentPoints: { cultivation: 1, comprehension: 1, spells: 1 },
      path: "spirit",
      cultivationChoice: "Mortal wood breathing method",
      spellChoice: "Spirit Bolt",
      startingWeapon: "walking staff"
    });

    expect(result.remainingCP).toBe(0);
    expect(result.valid).toBe(true);
    expect(result.derived).toMatchObject({
      strength: 1.5,
      agility: 2.5,
      willpower: 5.5,
      stamina: 10,
      spiritEnergyRank: 5,
      spiritEnergy: 30,
      soulTrack: 50,
      rankedStats: {
        strength: { rank: 1, half: true, overflow: 0 },
        agility: { rank: 2, half: true, overflow: 0 },
        willpower: { rank: 5, half: true, overflow: 0 }
      }
    });
  });

  it("matches the Teiga worked example", () => {
    const result = calculateCharacterCreation({
      ancestryIds: ["human"],
      backgroundIds: ["farmer"],
      physiqueIds: ["fiend", "bull-strength"],
      statPoints: { strength: 2, agility: 1, willpower: 0 },
      talentPoints: { martialArt: 2, cultivation: 1 },
      path: "body",
      cultivationChoice: "Stone Breaker Fist body manual",
      martialChoice: "Stone Breaker Fist",
      startingWeapon: "fists"
    });

    expect(result.remainingCP).toBe(0);
    expect(result.valid).toBe(true);
    expect(result.derived).toMatchObject({
      strength: 5.5,
      agility: 3,
      willpower: 2,
      stamina: 75,
      physicalDamage: 5,
      defense: 5
    });
  });

  it("enforces CP, stat, talent, and hardship constraints", () => {
    const result = calculateCharacterCreation({
      ancestryIds: ["immortal"],
      backgroundIds: ["civilian"],
      physiqueIds: ["tyrant-king", "spirit-king"],
      statPoints: { strength: 3, agility: 0, willpower: 0 },
      talentPoints: { cultivation: 3 },
      path: "spirit",
      cultivationChoice: "Mortal method",
      spellChoice: "Spirit Bolt"
    });

    expect(result.valid).toBe(false);
    expect(result.remainingCP).toBe(-10);
    expect(result.errors).toContain("Character Points cannot go below zero.");
  });

  it("rejects pooled stat and talent allocations above three and returns adjusted ranks", () => {
    const result = calculateCharacterCreation({
      ancestryIds: ["human"],
      backgroundIds: ["civilian", "scholar"],
      physiqueIds: ["spirit"],
      statPoints: { strength: 3, agility: 3, willpower: 3 },
      talentPoints: { cultivation: 3, comprehension: 1 },
      path: "spirit",
      cultivationChoice: "Mortal method",
      spellChoice: "Spirit Bolt"
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain("The 3-point free Stat budget cannot be exceeded.");
    expect(result.errors).toContain("The 3-point free Talent budget cannot be exceeded.");
    expect(result.derived?.talents).toMatchObject({ cultivation: 4, comprehension: 1.5 });
  });
});
