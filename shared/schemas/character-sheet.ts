import { z } from "zod";

// Extensible character-sheet data model (docs/WireFrame/UI_Implementation.md).
// Core principle: NOT a collection of hardcoded fields. Everything here is data with stable IDs,
// reusable shapes, configurable types, optional custom metadata, and per-character customisation.
// Stored inside `characterData.sheet`; `CharacterDataSchema` stays open (`.passthrough()`) so
// players/GMs can add fields without database migrations or source changes.

export const SheetFieldTypeSchema = z.enum(["text", "number", "boolean", "longText", "select"]);
export type SheetFieldType = z.infer<typeof SheetFieldTypeSchema>;

export const SheetSelectOptionSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1).max(200)
}).passthrough();
export type SheetSelectOption = z.infer<typeof SheetSelectOptionSchema>;

// A single attribute / statistic / custom property.
// `value` is `unknown` so custom data types and shapes are not assumed; `fieldType` says how to render/edit.
export const SheetFieldSchema = z.object({
  id: z.string().trim().min(1),                       // stable ID
  name: z.string().trim().min(1).max(120),            // renamable label
  fieldType: SheetFieldTypeSchema.default("text"),
  value: z.unknown().optional(),                      // current value (manual) — shape depends on fieldType
  description: z.string().max(2000).optional(),       // optional notes
  category: z.string().trim().max(120).optional(),    // optional grouping
  order: z.number().int().default(0),                 // display order
  options: z.array(SheetSelectOptionSchema).optional(),// configurable choices for `select`
  // Derived-value support (distinction between manual and automatically calculated).
  source: z.enum(["manual", "calculated"]).default("manual"),
  formula: z.string().max(2000).optional(),           // human-readable rule when source==='calculated'
  contributingFieldIds: z.array(z.string()).optional(),// inspect contributing values
  sectionId: z.string().optional(),                   // current section (move fields between sections)
  metadata: z.record(z.unknown()).optional()          // custom metadata where appropriate
}).passthrough();
export type SheetField = z.infer<typeof SheetFieldSchema>;

export const SheetSectionSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  order: z.number().int().default(0),
  description: z.string().max(2000).optional(),
  fields: z.array(SheetFieldSchema).default([]),
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetSection = z.infer<typeof SheetSectionSchema>;

export const SheetResourceSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  current: z.number().default(0),
  max: z.number().optional(),                         // omit for unbounded resources
  description: z.string().max(2000).optional(),
  order: z.number().int().default(0),
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetResource = z.infer<typeof SheetResourceSchema>;

export const SheetTechniqueCategorySchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120)
}).passthrough();
export type SheetTechniqueCategory = z.infer<typeof SheetTechniqueCategorySchema>;

export const SheetTechniqueSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  categoryId: z.string().optional(),                  // no fixed set; custom categories
  rank: z.string().max(120).optional(),               // rank or grade (if applicable)
  requirements: z.string().max(2000).optional(),      // optional
  effects: z.string().max(2000).optional(),           // optional
  notes: z.string().max(5000).optional(),
  order: z.number().int().default(0),
  properties: z.array(SheetFieldSchema).default([]),  // custom properties; different types may have different props
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetTechnique = z.infer<typeof SheetTechniqueSchema>;

export const SheetEquipmentSlotSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  order: z.number().int().default(0),
  acceptedSlotTypes: z.array(z.string()).optional(),  // item slot types compatible with this slot
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetEquipmentSlot = z.infer<typeof SheetEquipmentSlotSchema>;

export const SheetItemCategorySchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120)
}).passthrough();
export type SheetItemCategory = z.infer<typeof SheetItemCategorySchema>;

export const SheetInventoryItemSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  quantity: z.number().int().min(0).default(1),
  categoryId: z.string().optional(),                  // configurable categories; not only weapons/armour
  weight: z.number().optional(),                      // optional
  value: z.number().optional(),                       // optional
  rarity: z.string().max(120).optional(),             // optional rarity or grade
  notes: z.string().max(5000).optional(),
  order: z.number().int().default(0),
  properties: z.array(SheetFieldSchema).default([]),  // custom item properties
  slotTypes: z.array(z.string()).optional(),          // which slot types it is compatible with
  equippedSlotIds: z.array(z.string()).default([]),   // occupies one or more slots; same item, no duplicate
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetInventoryItem = z.infer<typeof SheetInventoryItemSchema>;

export const SheetHistoryEntrySchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  date: z.string(),                                   // ISO timestamp or free-form date
  category: z.string().max(120).optional(),           // optional event category
  author: z.string().max(120).optional(),             // who recorded it
  relatedElement: z.string().max(200).optional(),     // optional related character element
  source: z.enum(["manual", "automatic"]).default("manual"),
  order: z.number().int().default(0),
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type SheetHistoryEntry = z.infer<typeof SheetHistoryEntrySchema>;

export const CharacterSheetDataSchema = z.object({
  sections: z.array(SheetSectionSchema).default([]),          // configurable stats sections + custom sections
  resources: z.array(SheetResourceSchema).default([]),        // add/remove resources
  techniques: z.array(SheetTechniqueSchema).default([]),      // no predefined maximum
  techniqueCategories: z.array(SheetTechniqueCategorySchema).default([]), // custom categories
  equipmentSlots: z.array(SheetEquipmentSlotSchema).default([]), // data-driven, configurable slots
  inventory: z.array(SheetInventoryItemSchema).default([]),   // carried + equipped (same item)
  itemCategories: z.array(SheetItemCategorySchema).default([]),
  history: z.array(SheetHistoryEntrySchema).default([]),      // character bibliography & personal journey/notes (authored entries only; server account/change history is separate)
  subtitle: z.string().max(500).optional(),                   // optional short summary (also identity.subtitle)
  portrait: z.string().max(2000).optional(),                  // optional portrait URL (also identity.portrait)
  metadata: z.record(z.unknown()).optional()
}).passthrough();
export type CharacterSheetData = z.infer<typeof CharacterSheetDataSchema>;

// Pre-generated equipment slots every character starts with at creation.
// Names only — callers supply fresh IDs per character via defaultEquipmentSlots().
export const DEFAULT_EQUIPMENT_SLOT_NAMES = ["Head", "Left Arm", "Right Arm", "Boot", "Legs", "Chest", "Belt", "Accessory", "Additional Accessory"] as const;

export function defaultEquipmentSlots(makeId: () => string): SheetEquipmentSlot[] {
  return DEFAULT_EQUIPMENT_SLOT_NAMES.map((name, order) => ({ id: makeId(), name, order }));
}

// Seed default equipment slots into `characterData.sheet` when absent.
// An existing slots array (even empty — the user deleted them all) is
// respected unchanged, and the original object is returned in that case.
export function withDefaultEquipmentSlots(characterData: Record<string, unknown>, makeId: () => string): Record<string, unknown> {
  const sheetValue = characterData.sheet;
  const sheet = sheetValue && typeof sheetValue === "object" && !Array.isArray(sheetValue) ? sheetValue as Record<string, unknown> : {};
  if (Array.isArray(sheet.equipmentSlots)) return characterData;
  return { ...characterData, sheet: { ...sheet, equipmentSlots: defaultEquipmentSlots(makeId) } };
}

export const EMPTY_SHEET: CharacterSheetData = {
  sections: [],
  resources: [],
  techniques: [],
  techniqueCategories: [],
  equipmentSlots: DEFAULT_EQUIPMENT_SLOT_NAMES.map((name, order) => ({ id: `default-slot-${order + 1}`, name, order })),
  inventory: [],
  itemCategories: [],
  history: []
};
