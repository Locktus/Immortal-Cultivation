// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CharacterSheet } from "./CharacterSheet";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const character = { id: "c1", name: "Test Hero", characterData: {}, rulesVersion: null };

function setupFetch(patchSpy?: (body: unknown) => void) {
  vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (url === "/api/characters/c1" && method === "GET") return Promise.resolve(jsonResponse({ character }));
    if (url === "/api/rules/character-creation") return Promise.resolve(jsonResponse({ ancestries: [], backgrounds: [], physiques: [] }));
    if (url === "/api/rules/character-creation/calculate") return Promise.resolve(jsonResponse({ remainingCP: 0, derived: {} }));
    if (url === "/api/characters/c1/history") return Promise.resolve(jsonResponse({ history: [{ id: "a1", eventType: "UPDATED", description: "Account change event", createdAt: "2026-01-01T00:00:00.000Z", userId: "u1" }] }));
    if (url === "/api/characters/c1" && method === "PATCH") {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      patchSpy?.(body);
      return Promise.resolve(jsonResponse({ character: { ...character, ...(body.name ? { name: body.name } : {}), characterData: body.characterData ?? character.characterData } }));
    }
    return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
  }));
}

function renderSheet() {
  render(
    <MemoryRouter initialEntries={["/characters/c1/sheet"]}>
      <Routes><Route path="/characters/:characterId/sheet" element={<CharacterSheet />} /></Routes>
    </MemoryRouter>
  );
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("extensible character sheet", () => {
  it("renders exactly four primary tabs", async () => {
    setupFetch();
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["Stats", "Techniques", "Inventory", "History"]);
  });

  it("adds a custom section + custom field and persists it (no hardcoded fields)", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("button", { name: "Add section" }));
    // rename the new section
    const sectionName = await screen.findByLabelText("Section name");
    fireEvent.change(sectionName, { target: { value: "My Custom Section" } });
    // add a field
    fireEvent.click(screen.getByRole("button", { name: "Add statistic / custom field" }));
    const fieldName = await screen.findByLabelText("Field name");
    fireEvent.change(fieldName, { target: { value: "Luck" } });

    await waitFor(() => {
      const body = lastPatch as any;
      const sections = body?.characterData?.sheet?.sections ?? [];
      expect(sections.length).toBeGreaterThan(0);
      expect(sections.some((s) => s.name === "My Custom Section")).toBe(true);
      expect(sections.flatMap((s) => s.fields).some((f) => f.name === "Luck")).toBe(true);
    });
  });

  it("adds a technique and persists it on the Techniques tab", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "Techniques" }));
    fireEvent.click(screen.getByRole("button", { name: "Add technique" }));
    const name = await screen.findByLabelText("Technique name");
    fireEvent.change(name, { target: { value: "Flying Sword" } });

    await waitFor(() => {
      const body = lastPatch as any;
      expect((body?.characterData?.sheet?.techniques ?? []).some((t) => t.name === "Flying Sword")).toBe(true);
    });
  });

  it("pre-generates the default equipment slots on the Inventory tab", async () => {
    setupFetch();
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    const slotNames = (await screen.findAllByLabelText("Slot name") as HTMLInputElement[]).map((i) => i.value);
    expect(slotNames).toEqual(["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"]);
  });

  it("edits a core stat on the Stats tab and persists it in sheet metadata", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("button", { name: "Raise Strength" }));
    await waitFor(() => {
      const body = lastPatch as any;
      expect(body?.characterData?.sheet?.metadata?.core?.numbers?.Strength).toBe(1);
    });
  });

  it("adds a manual journey entry on the History tab (bibliography & personal journey, not account history)", async () => {
    let lastPatch: unknown;
    setupFetch((b) => { lastPatch = b; });
    renderSheet();
    await screen.findByRole("heading", { name: "Test Hero" });

    fireEvent.click(screen.getByRole("tab", { name: "History" }));
    // Server account/change events must not be shown as the character's history.
    expect(screen.queryByText(/Account change event/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add journey entry" }));
    await waitFor(() => {
      const body = lastPatch as any;
      const entries = body?.characterData?.sheet?.history ?? [];
      expect(entries.length).toBeGreaterThan(0);
      expect(entries[0].category).toBe("Journey");
    });
  });
});

