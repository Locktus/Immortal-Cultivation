// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function mockFetch(handler: (url: string, init?: RequestInit) => Response) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => Promise.resolve(handler(String(input), init)));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("application shell", () => {
  it("sends unauthenticated visitors from the root to sign-in with a create-account link", async () => {
    mockFetch(() => jsonResponse({ error: { code: "UNAUTHENTICATED" } }, 401));

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Sign In" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Create account" }).getAttribute("href")).toBe("/register");
  });

  it("renders the dashboard for an authenticated user and supports signing out", async () => {
    const fetchMock = mockFetch((url, init) => {
      if (url === "/api/auth/logout" && init?.method === "POST") return jsonResponse({ success: true });
      return jsonResponse({ user: { id: "user-1", username: "Tester", email: "tester@example.com" } });
    });

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Sign In" })).toBeTruthy();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/auth/logout", { method: "POST" });
  });

  it("renders the characters route after verifying the session", async () => {
    mockFetch((url) => url.startsWith("/api/characters?")
      ? jsonResponse({ characters: [] })
      : jsonResponse({ user: { id: "user-1", username: "Tester", email: "tester@example.com" } }));

    render(
      <MemoryRouter initialEntries={["/characters"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("heading", { name: "My Characters" })).toBeTruthy();
  });
});
