// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CampaignCharacters } from "../campaigns/CampaignCharacters";
import { CharacterEditor } from "./CharacterLibrary";
import { CharacterSheet } from "./CharacterSheet";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("character flows", () => {
  it("hydrates saved identity data before mounting the editor", async () => {
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/characters/character-2") return Promise.resolve(jsonResponse({
        character: { id: "character-2", name: "Loaded Cultivator", characterData: { creation: { identity: { name: "Loaded Cultivator" }, draft: {} } } }
      }));
      if (url === "/api/rules/character-creation") return Promise.resolve(jsonResponse({
        rulesVersion: "test", startingCP: 5, freeStatPoints: 3, freeTalentPoints: 3,
        ancestries: [], backgrounds: [], physiques: [], rank1Spells: [], startingMartialArts: []
      }));
      if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({ valid: false, errors: [], remainingCP: 5 }));
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    }));

    render(
      <MemoryRouter initialEntries={["/characters/character-2/edit"]}>
        <Routes><Route path="/characters/:characterId/edit" element={<CharacterEditor />} /></Routes>
      </MemoryRouter>
    );

    expect((await screen.findByRole("textbox", { name: "Character Name" })).getAttribute("value")).toBe("Loaded Cultivator");
  });

  it("shows a saved character sheet with calculated stats and an edit action", async () => {
    const character = {
      id: "character-1",
      name: "Saved Hero",
      characterData: {
        creation: {
          status: "COMPLETE",
          identity: { age: "24", description: "A wandering cultivator", appearance: "Blue robes" },
          draft: { ancestryIds: ["human"], backgroundIds: ["civilian"], physiqueIds: [], path: "spirit", cultivationChoice: "Mortal method", statPoints: { strength: 2, agility: 1, willpower: 0 }, talentPoints: { spells: 1 } }
        }
      }
    };
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/characters/character-1") return Promise.resolve(jsonResponse({ character }));
      if (url === "/api/rules/character-creation") return Promise.resolve(jsonResponse({
        ancestries: [{ id: "human", name: "Human Ancestor" }],
        backgrounds: [{ id: "civilian", name: "Civilian" }],
        physiques: []
      }));
      if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({
        remainingCP: 5,
        derived: { strength: 4, agility: 3, willpower: 2, stamina: 40, physicalDamage: 4, defense: 4, attackSpeed: 3, movementSpeed: 3, spiritEnergy: 14, spiritEnergyControl: 2, soulDefense: 2, soulStrength: 2, soulTrack: 20, talents: { spells: 1, comprehension: 1.5 } }
      }));
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    }));

    render(
      <MemoryRouter initialEntries={["/characters/character-1/sheet"]}>
        <Routes><Route path="/characters/:characterId/sheet" element={<CharacterSheet />} /></Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Saved Hero" })).toBeTruthy();
    expect((screen.getByLabelText("Ancestry") as HTMLInputElement).value).toBe("Human Ancestor");
    expect(screen.getAllByText(/Rank 4 \(Above Average\)/).length).toBeGreaterThan(0);
    expect(screen.getByText("Average")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Edit Character" }).getAttribute("href")).toBe("/characters/character-1/edit");
  });

  it("copies a personal character into the selected campaign", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/characters") return Promise.resolve(jsonResponse({ characters: [{ id: "personal-1", name: "My Cultivator" }] }));
      if (url === "/api/campaigns/campaign-1/characters/from-personal/personal-1" && init?.method === "POST") {
        return Promise.resolve(jsonResponse({ character: { id: "campaign-character-1", name: "My Cultivator" } }, 201));
      }
      if (url === "/api/campaigns/campaign-1/characters") return Promise.resolve(jsonResponse({ characters: [] }));
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/campaigns/campaign-1/characters"]}>
        <Routes><Route path="/campaigns/:campaignId/characters" element={<CampaignCharacters />} /></Routes>
      </MemoryRouter>
    );

    fireEvent.change(await screen.findByRole("combobox", { name: "Personal character to add" }), { target: { value: "personal-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Add to Campaign" }));
    expect((await screen.findByRole("status")).textContent).toContain("My Cultivator was added to this campaign.");
    expect(fetchMock).toHaveBeenCalledWith("/api/campaigns/campaign-1/characters/from-personal/personal-1", { method: "POST" });
  });
});