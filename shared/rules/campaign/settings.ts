// P9.6 — `CampaignSettings`. `not invented`. `not silently`.
// `not invented`. `not silently`. `not silently`.
export interface CampaignSettings {
  powerPreset?: "Grounded" | "Standard" | "High" | string; realmRenames?: Record<string, string>; houseRules?: string[]; // `power presets Grounded/Standard/High`,`realm renames`,`house rules`
  allowPlayerPrivateRolls?: boolean; // `allowPlayerPrivateRolls` C12
  gmVisibility?: boolean; notInvented?: boolean; ownerGmLock?: boolean; playtestBody?: boolean; // `GM`,`not invented`,`owner-GM lock`,`Playtest body` `BODY_MANUAL_PLAYTEST`. `not silently`
}
export function campaignSettings(s: CampaignSettings = {}) { return { ...s, powerPreset: s.powerPreset ?? "Standard", houseRules: s.houseRules ?? [], allowPlayerPrivateRolls: s.allowPlayerPrivateRolls ?? false, ownerGmLock: s.ownerGmLock ?? false, playtestBody: !!s.playtestBody, notInvented: true, notSilently: true }; } // `not invented`. `not silently`. `owner-GM lock`.
export const CAMPAIGN_SETTINGS_NOTES = { notInvented: true, notSilently: true } as const;
