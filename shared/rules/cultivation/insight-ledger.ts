// P4.18 — Insight ledger (Core Rulebook Ch.7; `not invented`; `not silently`; `GM`; `history`; `min1`; caps recorded).
import { INSIGHT_EARN, INSIGHT_SPEND, applyComprehensionDiscount, type InsightCost } from "./insight.js";

export const INSIGHT_CAPS = { note: "caps recorded; `not invented` numeric cap unless sourced; GM" } as const;
export type InsightLedgerEntry = { id?: string; kind: "earn" | "spend"; amount: number; source?: string; createdAt?: string; }; // `history`
export interface InsightLedger { balance: number; entries: InsightLedgerEntry[]; }

export function earnInsight(ledger: InsightLedger, amount: number, source: string): InsightLedger { // earn table `INSIGHT_EARN`; `not invented`; `not silently`
  const amt = Math.max(0, Math.floor(amount)); return { balance: ledger.balance + amt, entries: [...ledger.entries, { kind: "earn", amount: amt, source, createdAt: new Date().toISOString() }] };
}
export function spendInsight(ledger: InsightLedger, baseCost: number, comprehensionStep = 0, what?: string, opts?: { comprehensionDiscountable?: boolean; min1?: boolean; cultivation?: boolean; martialArt?: boolean; }): { ledger: InsightLedger | null; cost: number; allowed: boolean; note: string; } {
  if (opts?.martialArt) return { ledger: null, cost: 0, allowed: false, note: "Martial Art Talent cannot be raised with Insight; `not invented`." }; // P4.19
  let cost = baseCost; // `cultivation` always 3 `not discounted`
  if (!opts?.cultivation && (opts?.comprehensionDiscountable ?? true)) cost = applyComprehensionDiscount(baseCost, comprehensionStep); // `min1`
  if (opts?.cultivation) cost = INSIGHT_SPEND.cultivationTalentOneStep.base; // cultivation always 3
  if (ledger.balance < cost) return { ledger: null, cost, allowed: false, note: "insufficient Insight" };
  return { ledger: { balance: ledger.balance - cost, entries: [...ledger.entries, { kind: "spend", amount: cost, source: what, createdAt: new Date().toISOString() }] }, cost, allowed: true, note: "`min1`; `not silently`." };
}

// `not invented`. `Battle Maniac`, `Immortal Ancestor` +1, `Soul Palace +25`, `GM`. earn table `INSIGHT_EARN`.
export const INSIGHT_EARN_TABLE = INSIGHT_EARN; export const INSIGHT_SPEND_TABLE = INSIGHT_SPEND;
export const INSIGHT_LEDGER_NOTES = {
  battleManiac: INSIGHT_EARN.battleManiacCombatTechniqueUpgrade, // `Battle Maniac`
  immortalAncestorPlus1: INSIGHT_EARN.immortalAncestorOpportunityOncePerSession, // `Immortal Ancestor` +1
  soulPalacePlus25: 25, // `Soul Palace +25`; `not invented` beyond roadmap note
  gm: true, caps: INSIGHT_CAPS
} as const;
export type InsightCostEntry = InsightCost;
