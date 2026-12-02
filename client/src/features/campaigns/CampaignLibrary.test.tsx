// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CreateCampaign } from "./CampaignLibrary";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("campaign creation", () => {
  it("submits the private-roll setting selected on the form", async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(jsonResponse({ campaign: { id: "campaign-1" } }, 201))
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/campaigns/new"]}>
        <Routes>
          <Route path="/campaigns/new" element={<CreateCampaign />} />
          <Route path="/campaigns/:campaignId" element={<h1>Campaign created</h1>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Campaign Name" }), { target: { value: "Private Roll Campaign" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Allow players to make private rolls" }));
    fireEvent.click(screen.getByRole("button", { name: "Create Campaign" }));

    expect(await screen.findByRole("heading", { name: "Campaign created" })).toBeTruthy();
    const request = fetchMock.mock.calls[0];
    expect(JSON.parse(String(request[1]?.body))).toMatchObject({
      name: "Private Roll Campaign",
      allowPlayerPrivateRolls: true
    });
  });
});