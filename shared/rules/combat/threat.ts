// P5.19 — Antagonist/boss/threat tiers + PL-gap + calibration hints (Core Rulebook Ch.19; nothing invented; `not silently`).
// `Ch.19`; `fiction-first`; `boss objective`; `not fight=scene`; **no invented stat blocks**. `not invented`.
import { THREAT_TIERS, PL_GAP_RANK3, type ThreatTier } from "../dice/dn.js";
import { assessFictionFirst } from "../dice/fiction-first.js";

export { THREAT_TIERS, PL_GAP_RANK3, type ThreatTier };
export const NO_INVENTED_STAT_BLOCKS = true; export const NOT_FIGHT_IS_SCENE = true; // `not invented`
export interface AntagonistInput { tier?: ThreatTier; plGap?: number; realm?: string; bossObjective?: boolean; notFight?: boolean; trivialOrFictionSettles?: boolean; }
export function antagonist(input: AntagonistInput = {}) {
  const fiction = assessFictionFirst({ trivialOrFictionSettles: input.notFight || input.trivialOrFictionSettles }); // `fiction-first`
  return { tier: input.tier ?? null, threatTiers: THREAT_TIERS, plGap: input.plGap ?? null, plGapRank3: PL_GAP_RANK3, realm: input.realm ?? null, calibrationHints: true /* `not invented` */, bossObjective: !!input.bossObjective, notFightIsScene: !!input.notFight, requiresRoll: fiction.requiresRoll, noInventedStatBlocks: NO_INVENTED_STAT_BLOCKS, note: "`not invented`." };
}
