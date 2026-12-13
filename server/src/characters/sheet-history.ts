// Granular, append-only automatic history events for the extensible character sheet.
// docs/WireFrame/UI_Implementation.md §7. Never rewrites existing history.
// NOTE: these are server-side change/audit records, separate from the
// character's bibliography/journey entries shown on the sheet History tab.
// Compares previous vs next `characterData` and emits specific event types in addition to generic UPDATED.

export interface SheetHistoryEvent { type: string; description: string; previous?: Record<string, unknown>; next?: Record<string, unknown>; }

function asRecord(v: unknown): Record<string, unknown> { return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {}; }
function asArray(v: unknown): Array<Record<string, unknown>> { return Array.isArray(v) ? v.filter((x) => x && typeof x === "object") as Array<Record<string, unknown>> : []; }
function byId(list: Array<Record<string, unknown>>): Map<string, Record<string, unknown>> {
  const m = new Map<string, Record<string, unknown>>();
  for (const item of list) { const id = typeof item.id === "string" ? item.id : undefined; if (id) m.set(id, item); }
  return m;
}
function nameOf(v: Record<string, unknown> | undefined, fallback = "item"): string { return typeof v?.name === "string" ? v.name : (typeof v?.title === "string" ? v.title : fallback); }
function sheetOf(data: Record<string, unknown> | null | undefined): Record<string, unknown> { return asRecord(asRecord(data).sheet); }

export function diffSheetEvents(prevData: Record<string, unknown> | null | undefined, nextData: Record<string, unknown> | null | undefined): SheetHistoryEvent[] {
  const events: SheetHistoryEvent[] = [];
  const prev = asRecord(prevData);
  const next = asRecord(nextData);
  const prevSheet = sheetOf(prev);
  const nextSheet = sheetOf(next);

  // --- Techniques learned / removed ---
  const prevTech = byId(asArray(prevSheet.techniques));
  const nextTech = byId(asArray(nextSheet.techniques));
  for (const [id, t] of nextTech) if (!prevTech.has(id)) events.push({ type: "TECHNIQUE_LEARNED", description: `Technique learned: ${nameOf(t, "technique")}`, next: t });
  for (const [id, t] of prevTech) if (!nextTech.has(id)) events.push({ type: "TECHNIQUE_REMOVED", description: `Technique removed: ${nameOf(t, "technique")}`, previous: t });

  // --- Items acquired / removed / equipped ---
  const prevInv = byId(asArray(prevSheet.inventory));
  const nextInv = byId(asArray(nextSheet.inventory));
  for (const [id, it] of nextInv) {
    if (!prevInv.has(id)) {
      events.push({ type: "ITEM_ACQUIRED", description: `Item acquired: ${nameOf(it, "item")}`, next: it });
      if (Array.isArray(it.equippedSlotIds) && it.equippedSlotIds.length > 0) events.push({ type: "ITEM_EQUIPPED", description: `${nameOf(it, "item")} equipped`, next: { slots: it.equippedSlotIds as unknown[] } });
      continue;
    }
    const before = prevInv.get(id)!;
    const beforeSlots = Array.isArray(before.equippedSlotIds) ? (before.equippedSlotIds as unknown[]).length : 0;
    const afterSlots = Array.isArray(it.equippedSlotIds) ? (it.equippedSlotIds as unknown[]).length : 0;
    if (afterSlots !== beforeSlots || JSON.stringify(before.equippedSlotIds ?? []) !== JSON.stringify(it.equippedSlotIds ?? [])) {
      events.push({ type: afterSlots > beforeSlots ? "ITEM_EQUIPPED" : "ITEM_UNEQUIPPED", description: `${nameOf(it, "item")} equipment changed`, previous: { slots: (before.equippedSlotIds as unknown[]) ?? [] }, next: { slots: (it.equippedSlotIds as unknown[]) ?? [] } });
    }
  }
  for (const [id, it] of prevInv) if (!nextInv.has(id)) events.push({ type: "ITEM_REMOVED", description: `Item removed: ${nameOf(it, "item")}`, previous: it });

  // --- Attribute / statistic changed (custom sheet sections + core ranks) ---
  const flatPrev = JSON.stringify([...asArray(prevSheet.sections).flatMap((s) => asArray(s.fields))].sort((a, b) => String(a.id).localeCompare(String(b.id))));
  const flatNext = JSON.stringify([...asArray(nextSheet.sections).flatMap((s) => asArray(s.fields))].sort((a, b) => String(a.id).localeCompare(String(b.id))));
  if (flatPrev !== flatNext) events.push({ type: "ATTRIBUTE_CHANGED", description: "Attribute or statistic changed" });
  if (JSON.stringify(prev.core ?? null) !== JSON.stringify(next.core ?? null)) events.push({ type: "ATTRIBUTE_CHANGED", description: "Core attribute changed" });

  // --- Cultivation information changed ---
  const cultPrev = JSON.stringify({ progression: prev.progression ?? null, realm: prev.realm ?? null, creationDraft: asRecord(asRecord(prev.creation).draft) ?? null, path: asRecord(asRecord(prev.creation).draft).path ?? null });
  const cultNext = JSON.stringify({ progression: next.progression ?? null, realm: next.realm ?? null, creationDraft: asRecord(asRecord(next.creation).draft) ?? null, path: asRecord(asRecord(next.creation).draft).path ?? null });
  if (cultPrev !== cultNext) events.push({ type: "CULTIVATION_CHANGED", description: "Cultivation information changed" });

  return events;
}

