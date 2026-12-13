// Client-local mirror of shared `CharacterSheetData` (docs/WireFrame/UI_Implementation.md).
// Data-driven model: reusable shapes, stable IDs, configurable types, custom metadata.
// Kept in sync with shared/schemas/character-sheet.ts; server re-validates with Zod.

export type SheetFieldType = "text" | "number" | "boolean" | "longText" | "select";

export interface SheetSelectOption { id: string; label: string; }

export interface SheetField {
  id: string;
  name: string;
  fieldType: SheetFieldType;
  value?: unknown;
  description?: string;
  category?: string;
  order: number;
  options?: SheetSelectOption[];
  source: "manual" | "calculated";
  formula?: string;
  contributingFieldIds?: string[];
  sectionId?: string;
  metadata?: Record<string, unknown>;
}

export interface SheetSection {
  id: string;
  name: string;
  order: number;
  description?: string;
  fields: SheetField[];
  metadata?: Record<string, unknown>;
}

export interface SheetResource {
  id: string;
  name: string;
  current: number;
  max?: number;
  description?: string;
  order: number;
  metadata?: Record<string, unknown>;
}

export interface SheetTechniqueCategory { id: string; name: string; }

export interface SheetTechnique {
  id: string;
  name: string;
  description?: string;
  categoryId?: string;
  rank?: string;
  requirements?: string;
  effects?: string;
  notes?: string;
  order: number;
  properties: SheetField[];
  metadata?: Record<string, unknown>;
}

export interface SheetEquipmentSlot {
  id: string;
  name: string;
  description?: string;
  order: number;
  acceptedSlotTypes?: string[];
  metadata?: Record<string, unknown>;
}

export interface SheetItemCategory { id: string; name: string; }

export interface SheetInventoryItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  categoryId?: string;
  weight?: number;
  value?: number;
  rarity?: string;
  notes?: string;
  order: number;
  properties: SheetField[];
  slotTypes?: string[];
  equippedSlotIds: string[];
  metadata?: Record<string, unknown>;
}

// Bibliography / personal journey notes authored for the character (not account activity).
export interface SheetHistoryEntry {
  id: string;
  title: string;
  description?: string;
  date: string;
  category?: string;
  author?: string;
  relatedElement?: string;
  source: "manual" | "automatic";
  order: number;
  metadata?: Record<string, unknown>;
}

// Manual core-stat tracking on the Stats tab, stored in `sheet.metadata.core`.
// Derived base values come from the rules engine (creation choices); this holds
// everything after creation: resource balances, achievements/traits text,
// proficiency trackers, per-stat adjustments over the derived base, pool
// currents (damage/healing), and text overrides (background, realm, ...).
export interface CoreStatTracker {
  id: string;
  name: string;
  rank: string;
  current: number;
  max: number;
}

export interface CoreStatsData {
  numbers: Record<string, number>;
  text: Record<string, string>;
  trackers: CoreStatTracker[];
  adjustments?: Record<string, number>;
  currents?: Record<string, number>;
  overrides?: Record<string, string>;
}

export interface CharacterSheetData {
  sections: SheetSection[];
  resources: SheetResource[];
  techniques: SheetTechnique[];
  techniqueCategories: SheetTechniqueCategory[];
  equipmentSlots: SheetEquipmentSlot[];
  inventory: SheetInventoryItem[];
  itemCategories: SheetItemCategory[];
  history: SheetHistoryEntry[];
  subtitle?: string;
  portrait?: string;
  metadata?: Record<string, unknown>;
}

export const FIELD_TYPES: SheetFieldType[] = ["text", "number", "boolean", "longText", "select"];

export function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptySheet(): CharacterSheetData {
  return { sections: [], resources: [], techniques: [], techniqueCategories: [], equipmentSlots: defaultEquipmentSlots(), inventory: [], itemCategories: [], history: [] };
}

export function readSheet(characterData: Record<string, unknown> | undefined): CharacterSheetData {
  const raw = (characterData?.sheet ?? {}) as Partial<CharacterSheetData>;
  return {
    ...emptySheet(),
    ...raw,
    sections: Array.isArray(raw.sections) ? raw.sections : [],
    resources: Array.isArray(raw.resources) ? raw.resources : [],
    techniques: Array.isArray(raw.techniques) ? raw.techniques : [],
    techniqueCategories: Array.isArray(raw.techniqueCategories) ? raw.techniqueCategories : [],
    equipmentSlots: Array.isArray(raw.equipmentSlots) ? raw.equipmentSlots : defaultEquipmentSlots(),
    inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
    itemCategories: Array.isArray(raw.itemCategories) ? raw.itemCategories : [],
    history: Array.isArray(raw.history) ? raw.history : []
  };
}

export function sorted<T>(items: T[]): T[] {
  return [...items].sort((a, b) => (((a as { order?: number }).order ?? 0) - ((b as { order?: number }).order ?? 0)));
}

// Re-index `order` 0..n-1 in place order. Returns new array.
export function reindex<T extends { order: number }>(items: T[]): T[] {
  return items.map((item, index) => ({ ...item, order: index }));
}

// Pre-generated equipment slots every character starts with at creation.
// Keep in sync with DEFAULT_EQUIPMENT_SLOT_NAMES in shared/schemas/character-sheet.ts.
export const DEFAULT_EQUIPMENT_SLOT_NAMES = ["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"] as const;

export function defaultEquipmentSlots(): SheetEquipmentSlot[] {
  return DEFAULT_EQUIPMENT_SLOT_NAMES.map((name, order) => ({ id: newId(), name, order }));
}

export function fieldDisplayValue(field: SheetField): string {
  const v = field.value;
  if (v === undefined || v === null || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}
