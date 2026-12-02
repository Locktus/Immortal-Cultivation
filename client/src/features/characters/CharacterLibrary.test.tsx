// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterEditor } from "./CharacterLibrary";

const rulesVersion = "codex-working-draft-source-extracted";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("character creation wizard", () => {
  it("saves the catalog rules version and advances to the next step", async () => {
    let submittedRulesVersion: string | undefined;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/rules/character-creation") {
        return Promise.resolve(jsonResponse({
          rulesVersion,
          startingCP: 5,
          freeStatPoints: 3,
          freeTalentPoints: 3,
          ancestries: [],
          backgrounds: [],
          physiques: [],
          rank1Spells: [],
          startingMartialArts: []
        }));
      }
      if (url === "/api/rules/character-creation/calculate") {
        return Promise.resolve(jsonResponse({ valid: true, errors: [], remainingCP: 5 }));
      }
      if (url === "/api/characters" && init?.method === "POST") {
        const payload = JSON.parse(String(init.body)) as { rulesVersion?: string };
        submittedRulesVersion = payload.rulesVersion;
        if (!payload.rulesVersion || payload.rulesVersion.length > 60) {
          return Promise.resolve(jsonResponse({ error: { message: "Invalid rules version." } }, 400));
        }
        return Promise.resolve(jsonResponse({ character: { id: "character-1" } }, 201));
      }
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/characters/new"]}>
        <Routes>
          <Route path="/characters/new" element={<CharacterEditor />} />
        </Routes>
      </MemoryRouter>
    );

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Character Name" }), {
      target: { value: "Smoke Test Character" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));

    expect(await screen.findByRole("heading", { name: "Ancestry" })).toBeTruthy();
    expect(submittedRulesVersion).toBe(rulesVersion);
  });

  it("carries the CP pool into Physique and rejects a selection above budget", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/rules/character-creation") {
        return Promise.resolve(jsonResponse({
          rulesVersion,
          startingCP: 5,
          freeStatPoints: 3,
          freeTalentPoints: 3,
          ancestries: [{ id: "human", name: "Human", cost: 0, description: "Human ancestry" }],
          backgrounds: [{ id: "civilian", name: "Civilian", cost: 0, description: "Civilian background" }],
          physiques: [
            { id: "five-cp", name: "Five CP Physique", cost: 5, description: "Five CP" },
            { id: "extra-cp", name: "Extra CP Physique", cost: 1, description: "One CP" }
          ],
          rank1Spells: [],
          startingMartialArts: []
        }));
      }
      if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({ valid: false, errors: [], remainingCP: 5 }));
      if (url === "/api/characters" || url.startsWith("/api/characters/")) {
        return Promise.resolve(jsonResponse({ character: { id: "character-1" } }, 201));
      }
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/characters/new"]}>
        <Routes><Route path="/characters/new" element={<CharacterEditor />} /></Routes>
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole("button", { name: "Save and Continue" }));
    await screen.findByRole("heading", { name: "Ancestry" });
    expect(screen.getByText(/You have 5 total CP to use between the two sections/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));
    await screen.findByRole("heading", { name: "Physique" });
    fireEvent.click(screen.getByRole("checkbox", { name: /Five CP Physique/ }));
    expect(screen.getByText(/0 remaining of 5/)).toBeTruthy();
    const overBudgetOption = screen.getByRole("checkbox", { name: /Extra CP Physique/ }) as HTMLInputElement;
    fireEvent.click(overBudgetOption);
    expect((await screen.findByRole("alert")).textContent).toContain("would exceed the 5 CP budget");
    expect(overBudgetOption.checked).toBe(false);
  });

  it("warns before exceeding the Attribute and Talent point pools", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/rules/character-creation") return Promise.resolve(jsonResponse({
        rulesVersion,
        startingCP: 5,
        freeStatPoints: 3,
        freeTalentPoints: 3,
        ancestries: [],
        backgrounds: [],
        physiques: [],
        rank1Spells: [],
        startingMartialArts: []
      }));
      if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({
        valid: false,
        errors: [],
        remainingCP: 5,
        derived: { strength: 2, agility: 2, willpower: 2, talents: { artifactForging: 0, alchemy: 1.5, talisman: 0, martialArt: 0, spells: 0, movement: 0, cultivation: 0, comprehension: 0 } }
      }));
      if (url === "/api/characters" || url.startsWith("/api/characters/")) return Promise.resolve(jsonResponse({ character: { id: "character-1" } }, 201));
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/characters/new"]}>
  expect(screen.getByText("Average (+½)")).toBeTruthy();
        <Routes><Route path="/characters/new" element={<CharacterEditor />} /></Routes>
      </MemoryRouter>
    );

    for (const heading of ["Ancestry", "Physique", "Attributes"]) {
      fireEvent.click(await screen.findByRole("button", { name: "Save and Continue" }));
      await screen.findByRole("heading", { name: heading });
    }
    const [strength, agility] = screen.getAllByRole("spinbutton") as HTMLInputElement[];
    fireEvent.change(strength, { target: { value: "3" } });
    fireEvent.change(agility, { target: { value: "3" } });
    expect((await screen.findByRole("alert")).textContent).toContain("used all 3 free Attribute Points");
    expect(agility.value).toBe("0");

    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));
    await screen.findByRole("heading", { name: "Talents" });
    const [artifactForging, alchemy] = screen.getAllByRole("slider") as HTMLInputElement[];
    fireEvent.change(artifactForging, { target: { value: "2" } });
    fireEvent.change(alchemy, { target: { value: "2" } });
    expect((await screen.findByRole("alert")).textContent).toContain("used all 3 free Talent Points");
    expect(alchemy.value).toBe("0");
  });
});
