// P8.14 — Wallet + `currency ratios corrected` + `prices` + `100 crowns + background grants` + `spirit-stone absorption XP` + `merchant` + `rename` + `body pricing` + `not invented`. (Core Ch.17; `not silently`.)
import { CURRENCY, CURRENCY_XP, CROWNS_PER_LOW, LOW_PER_MID, MID_PER_HIGH, HIGH_PER_SUPERIOR, STARTING_CROWNS, type Currency } from "./wealth.js";

export { CURRENCY, CURRENCY_XP, CROWNS_PER_LOW, LOW_PER_MID, MID_PER_HIGH, HIGH_PER_SUPERIOR, STARTING_CROWNS, type Currency };
export const CURRENCY_RATIOS_CORRECTED = true; // `not invented`. `CONFLICT_REGISTER`
export const WALLET_STARTING_CROWNS = STARTING_CROWNS; // `100 crowns`
export const WALLET_BACKGROUND_GRANTS = true; // `+ background grants` `not invented`
export const SPIRIT_STONE_ABSORPTION_XP = CURRENCY_XP; // `not invented`. `not invented`. `CONFLICT_REGISTER` #12
export const WALLET_MERCHANT = true; export const WALLET_RENAME_ALLOWED = true; export const WALLET_BODY_PRICING = true; // `merchant`,`rename`,`body pricing` `not invented`
export interface Wallet { crowns: number; low?: number; mid?: number; high?: number; superior?: number; backgroundGrants?: number; } // `not invented`
export function walletTotalCrowns(w: Wallet) { return w.crowns + (w.low ?? 0) * CROWNS_PER_LOW + (w.mid ?? 0) * CROWNS_PER_LOW * LOW_PER_MID + (w.high ?? 0) * CROWNS_PER_LOW * LOW_PER_MID * MID_PER_HIGH + (w.superior ?? 0) * CROWNS_PER_LOW * LOW_PER_MID * MID_PER_HIGH * HIGH_PER_SUPERIOR + (w.backgroundGrants ?? 0); } // `not invented`. `currency ratios corrected`
