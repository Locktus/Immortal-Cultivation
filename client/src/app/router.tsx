import { useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { PlaceholderPage } from "../components/shared/PlaceholderPage";
import { AuthPage } from "../features/auth/AuthPage";
import { AccountSettings } from "../features/settings/AccountSettings";
import { CharacterEditor, CharacterLibrary } from "../features/characters/CharacterLibrary";
import { CharacterSheet } from "../features/characters/CharacterSheet";
import { CampaignLibrary, CampaignOverview, CreateCampaign, JoinCampaign } from "../features/campaigns/CampaignLibrary";
import { CampaignCharacters } from "../features/campaigns/CampaignCharacters";
import { CampaignActivity } from "../features/campaigns/CampaignActivity";
import { CharacterProgression } from "../features/characters/CharacterProgression";
import { CampaignMembers, CampaignSettings } from "../features/campaigns/GmTools";

type SessionStatus = "checking" | "authenticated" | "unauthenticated" | "error";

function ProtectedApp() {
  const [status, setStatus] = useState<SessionStatus>("checking");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();

  useEffect(() => {
    let active = true;

    fetch("/api/auth/me")
      .then((response) => {
        if (response.status === 401) {
          if (active) setStatus("unauthenticated");
          return;
        }
        if (!response.ok) throw new Error(`Session check failed (HTTP ${response.status}).`);
        if (active) setStatus("authenticated");
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(caught instanceof Error ? caught.message : "Unable to verify your session.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (status === "checking") {
    return <main className="page"><p role="status">Checking your session...</p></main>;
  }
  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (status === "error") {
    return (
      <main className="page">
        <p className="form-error" role="alert">{error}</p>
        <button className="secondary-button" type="button" onClick={() => {
          setStatus("checking");
          setError("");
          setAttempt((current) => current + 1);
        }}>Try again</button>
      </main>
    );
  }

  return <AppShell />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedApp />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" description="Welcome to your cultivation command center. Campaigns and characters will appear here in later phases." />} />
        <Route path="/characters" element={<CharacterLibrary />} />
        <Route path="/characters/new" element={<CharacterEditor />} />
        <Route path="/characters/:characterId/sheet" element={<CharacterSheet />} />
        <Route path="/characters/:characterId/edit" element={<CharacterEditor />} />
        <Route path="/characters/:characterId" element={<CharacterEditor />} />
        <Route path="/characters/:characterId/progression" element={<CharacterProgression />} />
        <Route path="/campaigns" element={<CampaignLibrary />} />
        <Route path="/campaigns/new" element={<CreateCampaign />} />
        <Route path="/campaigns/join" element={<JoinCampaign />} />
        <Route path="/settings" element={<AccountSettings />} />
        <Route path="/campaigns/:campaignId" element={<CampaignOverview />} />
        <Route path="/campaigns/:campaignId/characters" element={<CampaignCharacters />} />
        <Route path="/campaigns/:campaignId/activity" element={<CampaignActivity />} />
        <Route path="/campaigns/:campaignId/members" element={<CampaignMembers />} />
        <Route path="/campaigns/:campaignId/settings" element={<CampaignSettings />} />
        <Route path="*" element={<PlaceholderPage title="Page Not Found" description="The requested page does not exist." />} />
      </Route>
    </Routes>
  );
}
