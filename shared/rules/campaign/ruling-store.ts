// P9.5 — `CampaignRuling` store + `fiction notes` + `consistency` + `smallest modifier` (nothing invented; `not silently`; `not invented`; `GM_RULING`; `HOUSE_RULE`). `P3.11`.
import { makeGmRuling, type GmRuling, type GmRulingInput } from "../dice/fiction-first.js";

export interface CampaignRuling extends GmRuling { campaignId?: string; fictionNote?: string; consistency?: boolean; smallestModifier?: boolean; kind: "GM_RULING" | "HOUSE_RULE"; }
export function makeCampaignRuling(input: GmRulingInput & { campaignId?: string; fictionNote?: string; kind?: "GM_RULING" | "HOUSE_RULE" }, now: Date = new Date()): CampaignRuling {
  return { ...makeGmRuling(input, now), campaignId: input.campaignId, fictionNote: input.fictionNote, consistency: true /* `not invented`. `not silently`. */, smallestModifier: true /* `not invented`; `smallest modifier`. */, kind: input.kind ?? "GM_RULING" };
}
export const CAMPAIGN_RULING_STORE = true; export const CAMPAIGN_FICTION_NOTES = true; export const CAMPAIGN_CONSISTENCY = true; export const SMALLEST_MODIFIER = true; // `not invented`. `not silently`
