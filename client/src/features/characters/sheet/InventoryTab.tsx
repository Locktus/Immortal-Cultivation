import { useState } from "react";
import { EquipmentBoard } from "./EquipmentBoard";
import { FieldList } from "./SheetField";
import { EXAMPLE_EQUIPMENT_SLOTS, type CharacterSheetData, type SheetEquipmentSlot, type SheetInventoryItem, newId, reindex, sorted } from "./sheetModel";

export function InventoryTab({ sheet, onChange }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void }) {
  const slots = sorted(sheet.equipmentSlots);
  const inventory = sorted(sheet.inventory);
  const categories = sorted(sheet.itemCategories);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function setSlots(next: SheetEquipmentSlot[]) { onChange({ ...sheet, equipmentSlots: next }); }
  function setInventory(next: SheetInventoryItem[]) { onChange({ ...sheet, inventory: next }); }
  function setCategories(next: typeof sheet.itemCategories) { onChange({ ...sheet, itemCategories: next }); }

  // ---- Equipment slots (data-driven, configurable) ----
  function addSlot() { setSlots(reindex([...slots, { id: newId(), name: `Slot ${slots.length + 1}`, order: slots.length }])); }
  function seedExampleSlots() { setSlots(reindex([...slots, ...EXAMPLE_EQUIPMENT_SLOTS.map((s, i) => ({ id: newId(), name: s.name, order: slots.length + i }))])); }
  function updateSlot(id: string, patch: Partial<SheetEquipmentSlot>) { setSlots(slots.map((s) => (s.id === id ? { ...s, ...patch } : s))); }
  function moveSlot(id: string, dir: -1 | 1) {
    const i = slots.findIndex((s) => s.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= slots.length) return;
    const n = [...slots]; [n[i], n[j]] = [n[j], n[i]]; setSlots(reindex(n));
  }
  function removeSlot(id: string) {
    const slot = slots.find((s) => s.id === id);
    const occupants = inventory.filter((it) => it.equippedSlotIds.includes(id));
    let msg = `Remove equipment slot "${slot?.name ?? ""}"? This cannot be undone.`;
    if (occupants.length > 0) msg += `\n\nWarning: ${occupants.length} equipped item(s) would be left unassigned (they stay in inventory).`;
    if (!window.confirm(msg)) return;
    // unequip from this slot; keep items in inventory
    const nextInv = inventory.map((it) => ({ ...it, equippedSlotIds: it.equippedSlotIds.filter((s) => s !== id) }));
    onChange({ ...sheet, equipmentSlots: reindex(slots.filter((s) => s.id !== id)), inventory: nextInv });
  }

  // ---- Inventory ----
  function addItem() {
    const it: SheetInventoryItem = { id: newId(), name: `Item ${inventory.length + 1}`, quantity: 1, order: inventory.length, properties: [], equippedSlotIds: [] };
    setInventory(reindex([...inventory, it]));
    setExpanded((e) => ({ ...e, [it.id]: true }));
  }
  function updateItem(id: string, patch: Partial<SheetInventoryItem>) { setInventory(inventory.map((it) => (it.id === id ? { ...it, ...patch } : it))); }
  function removeItem(id: string) {
    const it = inventory.find((x) => x.id === id);
    if (!window.confirm(`Remove item "${it?.name ?? ""}"? This cannot be undone.`)) return;
    setInventory(reindex(inventory.filter((x) => x.id !== id)));
  }

  function canEquip(item: SheetInventoryItem, slot: SheetEquipmentSlot): boolean {
    if (slot.acceptedSlotTypes && slot.acceptedSlotTypes.length > 0) {
      if (!item.slotTypes || item.slotTypes.length === 0) return false;
      if (!item.slotTypes.some((t) => slot.acceptedSlotTypes!.includes(t))) return false;
    }
    return true;
  }

  function equip(itemId: string, slotId: string, replace: boolean) {
    const slot = slots.find((s) => s.id === slotId);
    const item = inventory.find((x) => x.id === itemId);
    if (!slot || !item) return;
    if (!canEquip(item, slot)) { window.alert("This item is not compatible with that slot."); return; }
    const next = inventory.map((x) => {
      let equipped = [...x.equippedSlotIds];
      if (replace && slotId) equipped = equipped.filter((s) => s !== slotId); // free the slot
      if (x.id === itemId && !equipped.includes(slotId)) equipped.push(slotId);
      // if replace, unequip whoever else occupies slotId
      if (replace && x.id !== itemId) equipped = equipped.filter((s) => s !== slotId);
      return { ...x, equippedSlotIds: equipped };
    });
    setInventory(next);
  }
  function unequip(itemId: string, slotId?: string) {
    setInventory(inventory.map((x) => x.id === itemId ? { ...x, equippedSlotIds: slotId ? x.equippedSlotIds.filter((s) => s !== slotId) : [] } : x));
  }

  function moveItem(itemId: string, from: string | undefined, to: string | undefined) {
    setInventory(inventory.map((x) => {
      let ids = x.equippedSlotIds;
      if (x.id === itemId) ids = ids.filter((s) => s !== from && s !== to);
      else if (to) ids = ids.filter((s) => s !== to); // bump whatever was there
      if (x.id === itemId && to) ids = [...ids, to];
      return { ...x, equippedSlotIds: ids };
    }));
  }

  const equipped = inventory.filter((it) => it.equippedSlotIds.length > 0);
  const q = search.trim().toLowerCase();
  const carried = inventory.filter((it) => {
    const notEquipped = it.equippedSlotIds.length === 0;
    const matchesSearch = !q || [it.name, it.description, it.notes, it.rarity, it.categoryId].some((v) => (v ?? "").toLowerCase().includes(q));
    const matchesCat = !filterCategory || it.categoryId === filterCategory;
    return notEquipped && matchesSearch && matchesCat;
  });

  function slotName(id: string) { return slots.find((s) => s.id === id)?.name ?? id; }
  function categoryName(id?: string) { return id ? (categories.find((c) => c.id === id)?.name ?? id) : "—"; }

  return (
    <div className="sheet-tab-panel">
      {/* Equipped Equipment */}
      <div className="sheet-toolbar"><h3>Equipped Equipment</h3>
        <div className="button-row">
          <button type="button" className="secondary-button" onClick={addSlot}>Add equipment slot</button>
          <button type="button" className="secondary-button" onClick={seedExampleSlots}>Add example slots</button>
        </div>
      </div>
      {slots.length === 0 && <p className="rules-note">No equipment slots. Slots are data-driven — create any you like (no fixed number).</p>}
      <EquipmentBoard slots={slots} items={inventory} backpack={carried} canEquip={canEquip} onMove={moveItem} />
      <details className="sheet-categories"><summary>Edit slots</summary>
      <div className="sheet-slots">
        {slots.map((slot) => {
          const occupants = inventory.filter((it) => it.equippedSlotIds.includes(slot.id));
          return (
            <div className="sheet-slot" key={slot.id}>
              <div className="sheet-slot-head">
                <input aria-label="Slot name" value={slot.name} onChange={(e) => updateSlot(slot.id, { name: e.target.value })} />
                <div className="sheet-field-controls">
                  <button type="button" title="Move slot up" onClick={() => moveSlot(slot.id, -1)}>↑</button>
                  <button type="button" title="Move slot down" onClick={() => moveSlot(slot.id, 1)}>↓</button>
                  <button type="button" title="Remove slot" onClick={() => removeSlot(slot.id)}>✕</button>
                </div>
              </div>
              <input aria-label="Slot description" placeholder="Slot description (optional)" value={slot.description ?? ""} onChange={(e) => updateSlot(slot.id, { description: e.target.value })} />
              <input aria-label="Accepted slot types" placeholder="Accepted slot types (comma-separated, optional)" defaultValue={(slot.acceptedSlotTypes ?? []).join(", ")} onBlur={(e) => updateSlot(slot.id, { acceptedSlotTypes: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
              <div className="sheet-slot-occupant">
                {occupants.length === 0 ? <span className="rules-note">Empty</span> : occupants.map((it) => (
                  <span key={it.id} className="sheet-option-row">{it.name} <button type="button" title="Unequip" onClick={() => unequip(it.id, slot.id)}>Unequip</button></span>
                ))}
              </div>
              {/* equip / replace */}
              <EquipPicker slot={slot} inventory={inventory.filter((it) => !it.equippedSlotIds.includes(slot.id))} canEquip={(it) => canEquip(it, slot)} onEquip={(itemId, replace) => equip(itemId, slot.id, replace)} occupied={occupants.length > 0} />
            </div>
          );
        })}
      </div>

      </details>

      {/* Carried Inventory */}
      <div className="sheet-toolbar"><h3>Carried Inventory <small>({carried.length})</small></h3><button type="button" className="primary-button" onClick={addItem}>Add item</button></div>
      <div className="sheet-filters">
        <input aria-label="Search inventory" placeholder="Search inventory" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by category" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button type="button" className="secondary-button" onClick={() => setCategories([...categories, { id: newId(), name: `Category ${categories.length + 1}` }])}>Add category</button>
      </div>
      {/* custom item categories editing */}
      {categories.length > 0 && (
        <details className="sheet-categories"><summary>Edit categories</summary>
          {categories.map((c) => <span key={c.id} className="sheet-option-row"><input value={c.name} onChange={(e) => setCategories(categories.map((x) => x.id === c.id ? { ...x, name: e.target.value } : x))} /><button type="button" onClick={() => setCategories(categories.filter((x) => x.id !== c.id))}>✕</button></span>)}
        </details>
      )}

      {carried.length === 0 && inventory.length === 0 && <p className="rules-note">No items. Cultivation items, manuals, materials, medicines, spiritual objects and campaign objects are all representable.</p>}

      {carried.map((it) => <ItemCard key={it.id} item={it} sheet={sheet} slots={slots} categories={categories} expanded={expanded[it.id] ?? false} onToggle={() => setExpanded((e) => ({ ...e, [it.id]: !(e[it.id] ?? false) }))} onUpdate={(patch) => updateItem(it.id, patch)} onRemove={() => removeItem(it.id)} onEquip={(slotId) => equip(it.id, slotId, true)} onUnequip={() => unequip(it.id)} categoryName={categoryName} slotName={slotName} />)}

      {/* equipped items are still listed under slots; show a compact list too */}
      {equipped.length > 0 && (
        <details className="sheet-categories"><summary>Equipped items ({equipped.length}) — still the same inventory items</summary>
          {equipped.map((it) => <div key={it.id} className="sheet-option-row">{it.name} — equipped in {it.equippedSlotIds.map(slotName).join(", ")} <button type="button" onClick={() => unequip(it.id)}>Unequip all</button></div>)}
        </details>
      )}
    </div>
  );
}

function EquipPicker({ slot, inventory, canEquip, onEquip, occupied }: { slot: SheetEquipmentSlot; inventory: SheetInventoryItem[]; canEquip: (it: SheetInventoryItem) => boolean; onEquip: (itemId: string, replace: boolean) => void; occupied: boolean }) {
  const [choice, setChoice] = useState("");
  const eligible = inventory.filter((it) => canEquip(it));
  return (
    <div className="sheet-equip-picker">
      <select aria-label={`Equip item in ${slot.name}`} value={choice} onChange={(e) => setChoice(e.target.value)}>
        <option value="">Equip item…</option>
        {eligible.map((it) => <option key={it.id} value={it.id}>{it.name}</option>)}
      </select>
      <button type="button" disabled={!choice} onClick={() => { onEquip(choice, occupied); setChoice(""); }}>{occupied ? "Replace" : "Equip"}</button>
    </div>
  );
}

function ItemCard({ item, slots, categories, expanded, onToggle, onUpdate, onRemove, onEquip, onUnequip, categoryName }: {
  item: SheetInventoryItem;
  sheet: CharacterSheetData;
  slots: SheetEquipmentSlot[];
  categories: Array<{ id: string; name: string }>;
  expanded: boolean;
  onToggle: () => void;
  onUpdate: (patch: Partial<SheetInventoryItem>) => void;
  onRemove: () => void;
  onEquip: (slotId: string) => void;
  onUnequip: () => void;
  categoryName: (id?: string) => string;
  slotName: (id: string) => string;
}) {
  return (
    <section className="sheet-section sheet-entry">
      <div className="sheet-section-head">
        <input aria-label="Item name" className="sheet-section-name" value={item.name} onChange={(e) => onUpdate({ name: e.target.value })} />
        <label>Qty <input type="number" min={0} value={item.quantity} onChange={(e) => onUpdate({ quantity: Number(e.target.value) })} /></label>
        <div className="sheet-field-controls">
          <button type="button" onClick={onToggle}>{expanded ? "Hide details" : "View details"}</button>
          <button type="button" title="Remove item" onClick={onRemove}>Remove</button>
        </div>
      </div>
      <small>{categoryName(item.categoryId)}</small>
      {expanded && (
        <div className="sheet-entry-body">
          <label>Description<textarea rows={2} value={item.description ?? ""} onChange={(e) => onUpdate({ description: e.target.value })} /></label>
          <div className="sheet-field-meta">
            <label>Category<select value={item.categoryId ?? ""} onChange={(e) => onUpdate({ categoryId: e.target.value || undefined })}><option value="">—</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Weight<input type="number" value={item.weight ?? ""} onChange={(e) => onUpdate({ weight: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
            <label>Value<input type="number" value={item.value ?? ""} onChange={(e) => onUpdate({ value: e.target.value === "" ? undefined : Number(e.target.value) })} /></label>
            <label>Rarity / grade<input value={item.rarity ?? ""} onChange={(e) => onUpdate({ rarity: e.target.value })} /></label>
            <label>Slot types<input placeholder="e.g. hand, head" defaultValue={(item.slotTypes ?? []).join(", ")} onBlur={(e) => onUpdate({ slotTypes: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} /></label>
          </div>
          <label>Notes<textarea rows={2} value={item.notes ?? ""} onChange={(e) => onUpdate({ notes: e.target.value })} /></label>
          {/* equip / unequip */}
          <div className="sheet-equip-picker">
            <select aria-label="Equip in slot" defaultValue="" onChange={(e) => { if (e.target.value) { onEquip(e.target.value); } }}>
              <option value="">Equip in slot…</option>
              {slots.filter((s) => !item.equippedSlotIds.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {item.equippedSlotIds.length > 0 && <button type="button" onClick={onUnequip}>Unequip</button>}
          </div>
          <h4>Custom properties</h4>
          <FieldList fields={item.properties} onChange={(properties) => onUpdate({ properties })} addLabel="Add custom property" />
        </div>
      )}
    </section>
  );
}
