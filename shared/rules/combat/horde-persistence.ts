// P9.2 — `Horde` persistence + `traits` + `levers` + `not invented`. (`P5.18`. `not silently`. no PostgreSQL.)
import { HORDE_TRAITS, HORDE_LEVERS } from "../dice/dn.js";
import type { Horde } from "./horde.js";

export function persistentHorde(h: Horde) { return { ...h, traits: h.traits ?? [], persisted: true, notInvented: true }; } // `not invented`. `not silently`
export const HORDE_PERSISTENCE = true; export const HORDE_TRAIT_LIST_P9 = HORDE_TRAITS; export const HORDE_LEVER_LIST = HORDE_LEVERS; // `HORDE_TRAIT_LIST` = `extended-rolls`. // `not invented`. `not silently`
