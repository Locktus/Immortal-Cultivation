import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { PlaceholderPage } from "../components/shared/PlaceholderPage";
import { AuthPage } from "../features/auth/AuthPage";
import { AccountSettings } from "../features/settings/AccountSettings";
import { CharacterEditor, CharacterLibrary } from "../features/characters/CharacterLibrary";
import { CampaignLibrary, CampaignOverview, CreateCampaign, JoinCampaign } from "../features/campaigns/CampaignLibrary";
import { CampaignCharacters } from "../features/campaigns/CampaignCharacters";
import { CampaignActivity } from "../features/campaigns/CampaignActivity";
import { CharacterProgression } from "../features/characters/CharacterProgression";
import { CampaignMembers, CampaignSettings } from "../features/campaigns/GmTools";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" description="Welcome to your cultivation command center. Campaigns and characters will appear here in later phases." />} />
        <Route path="/characters" element={<CharacterLibrary />} />
        <Route path="/characters/new" element={<CharacterEditor />} />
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
