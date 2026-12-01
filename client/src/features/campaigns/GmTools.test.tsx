// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CampaignSettings } from "./GmTools";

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

describe("campaign settings", () => {
  it("creates and displays an invitation code when requested", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/campaigns/campaign-1" && !init?.method) {
        return Promise.resolve(jsonResponse({
          campaign: {
            id: "campaign-1",
            name: "Smoke Test Campaign",
            description: "",
            gmNotes: "",
            allowPlayerPrivateRolls: false
          }
        }));
      }
      if (url === "/api/campaigns/campaign-1/invitations" && init?.method === "POST") {
        return Promise.resolve(jsonResponse({ invitation: { code: "smoke-invitation-code" } }, 201));
      }
      return Promise.resolve(jsonResponse({ error: { message: "Unexpected request." } }, 404));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter initialEntries={["/campaigns/campaign-1/settings"]}>
        <Routes>
          <Route path="/campaigns/:campaignId/settings" element={<CampaignSettings />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue("Smoke Test Campaign")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Generate Invitation" }));

    expect(await screen.findByText("smoke-invitation-code")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/api/campaigns/campaign-1/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
  });
});
