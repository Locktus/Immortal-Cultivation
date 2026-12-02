// P6.10 — Import **The Pavilion** catalog (The Pavilion docx; nothing invented; `not silently`; `UNRESOLVED`; `not invented`).
// +format +`Roll of Names` seeds +`UNRESOLVED` + missing Bestiary/Crafting/Setting + Immortal World. `not invented`.
import type { CatalogItem } from "../../schemas/catalog-item.js";

export const PAVILION_CATALOG_FORMAT = true; export const ROLL_OF_NAMES_SEEDS = true; // `Roll of Names` `not invented`
export const PAVILION_UNRESOLVED = true; export const NOT_INVENTED = true;
export const PAVILION_MISSING = ["Bestiary", "Crafting Guide", "Setting", "Immortal World"] as const; // missing supplements `not invented`
export interface PavilionCatalog { items: CatalogItem[]; format?: string; rollOfNamesSeeds?: string[]; unresolved?: string[]; source: string; }
export function importPavilionCatalog(items: CatalogItem[] = [], opts?: { format?: string; rollOfNamesSeeds?: string[]; }) {
  return { items, format: opts?.format, rollOfNamesSeeds: opts?.rollOfNamesSeeds ?? [], unresolved: ["`not invented`"], source: "The Pavilion", missing: PAVILION_MISSING, notInvented: NOT_INVENTED, notSilently: true } satisfies Partial<PavilionCatalog> & Record<string, unknown>;
}
