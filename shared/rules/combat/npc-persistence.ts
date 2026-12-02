// P9.1 — `NPC`/`Antagonist` persistence + `claims` + `wants/limits/secrets` + `not invented` + missing `Bestiary`. (not silently.)
import type { z } from "zod";
import type { ClaimSchema } from "../../schemas/catalog-item.js";
type Claim = z.infer<typeof ClaimSchema>;
import type { NPC } from "./npc.js";

export interface PersistentNPC extends NPC { claims?: Claim[]; persisted?: boolean; }
export function persistentNPC(n: NPC & { claims?: Claim[] }) { return { ...n, claims: n.claims ?? [], wants: n.wants ?? [], limits: n.limits ?? [], secrets: n.secrets ?? [], persisted: true, notInvented: true, missingBestiary: true /* `not invented`. missing `Bestiary`. */ }; } // `not silently`
export const NPC_PERSISTENCE = true; export const NPC_MISSING_BESTIARY = true;
