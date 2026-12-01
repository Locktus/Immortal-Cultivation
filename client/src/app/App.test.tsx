// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("application shell", () => {
  it("renders the dashboard and main navigation", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeTruthy();
  });

  it("renders the characters placeholder route", () => {
    render(
      <MemoryRouter initialEntries={["/characters"]}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "My Characters" })).toBeTruthy();
  });
});
