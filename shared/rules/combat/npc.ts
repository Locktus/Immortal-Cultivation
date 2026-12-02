// P5.17 — NPCs (Core Rulebook Ch.12/19; nothing invented; `not silently`; `not invented`).
// `CampaignCharacter`/NPC same sheet; `wants/limits/secrets`; `Resolve`; `stat block`; `natural defense`. `not invented`.
import { rollResolve } from "../dice/extended-rolls.js";
import type { Combatant } from "./combat.js";

export interface NPC {
  id: string; name: string; statBlock?: Record<string, unknown>; combatant?: Combatant; // `stat block`
  wants?: string[]; limits?: string[]; secrets?: string[]; naturalDefense?: boolean; // `not invented`
  campaignCharacterId?: string; // `CampaignCharacter`/NPC same sheet `not invented`
}
export function npc(input: NPC) { return { ...input, sameSheetAsCampaignCharacter: true, wants: input.wants ?? [], limits: input.limits ?? [], secrets: input.secrets ?? [], naturalDefense: !!input.naturalDefense, notInvented: true }; }
// `Resolve` (NPC use; `not to override players`; `not invented`). 
export function npcResolve(willpowerRank: number, realmBonus: number, difficultyNumber: number) { return rollResolve({ willpowerRank, realmBonus, difficultyNumber }); }
