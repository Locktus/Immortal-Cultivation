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
});
