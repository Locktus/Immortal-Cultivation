import { useState } from "react";
import { FieldList } from "./SheetField";
import { type CharacterSheetData, type SheetTechnique, newId, reindex, sorted } from "./sheetModel";

export function TechniquesTab({ sheet, onChange }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void }) {
  const techniques = sorted(sheet.techniques);
  const categories = sorted(sheet.techniqueCategories);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  function setTechniques(next: SheetTechnique[]) { onChange({ ...sheet, techniques: next }); }
  function setCategories(next: typeof sheet.techniqueCategories) { onChange({ ...sheet, techniqueCategories: next }); }

  function addTechnique() {
    const t: SheetTechnique = { id: newId(), name: `Technique ${techniques.length + 1}`, order: techniques.length, properties: [] };
    setTechniques(reindex([...techniques, t]));
    setExpanded((e) => ({ ...e, [t.id]: true }));
  }
  function update(id: string, patch: Partial<SheetTechnique>) { setTechniques(techniques.map((t) => (t.id === id ? { ...t, ...patch } : t))); }
  function remove(id: string) {
    const t = techniques.find((x) => x.id === id);
    if (!window.confirm(`Remove technique "${t?.name ?? ""}"? This cannot be undone.`)) return;
    setTechniques(reindex(techniques.filter((x) => x.id !== id)));
  }
  function duplicate(id: string) {
    const t = techniques.find((x) => x.id === id);
    if (!t) return;
    const copy: SheetTechnique = { ...t, id: newId(), name: `${t.name} (copy)`, order: techniques.length, properties: t.properties.map((p) => ({ ...p, id: newId() })) };
    setTechniques(reindex([...techniques, copy]));
  }
  function addCategory() {
    const name = `Category ${categories.length + 1}`;
    setCategories([...categories, { id: newId(), name }]);
  }

  const q = search.trim().toLowerCase();
  const visible = techniques.filter((t) => {
    const matchesSearch = !q || [t.name, t.description, t.notes, t.effects, t.requirements, t.rank].some((v) => (v ?? "").toLowerCase().includes(q));
    const matchesCat = !filterCategory || t.categoryId === filterCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="sheet-tab-panel">
      <div className="sheet-toolbar">
        <h3>Techniques <small>({techniques.length})</small></h3>
        <button type="button" className="primary-button" onClick={addTechnique}>Add technique</button>
      </div>

      <div className="sheet-filters">
        <input aria-label="Search techniques" placeholder="Search techniques" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by category" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <details className="sheet-categories">
        <summary>Custom categories ({categories.length})</summary>
        {categories.map((c) => (
          <span key={c.id} className="sheet-option-row">
            <input value={c.name} onChange={(e) => setCategories(categories.map((x) => x.id === c.id ? { ...x, name: e.target.value } : x))} />
            <button type="button" title="Remove category" onClick={() => setCategories(categories.filter((x) => x.id !== c.id))}>✕</button>
          </span>
        ))}
        <button type="button" onClick={addCategory}>Create custom category</button>
      </details>

      {techniques.length === 0 && <p className="rules-note">No techniques. No maximum — add as many as you like, each independently editable.</p>}

      {visible.map((t) => {
        const isOpen = expanded[t.id] ?? false;
        return (
          <section className="sheet-section sheet-entry" key={t.id}>
            <div className="sheet-section-head">
              <input aria-label="Technique name" className="sheet-section-name" value={t.name} onChange={(e) => update(t.id, { name: e.target.value })} />
              <div className="sheet-field-controls">
                <button type="button" onClick={() => setExpanded((e) => ({ ...e, [t.id]: !isOpen }))}>{isOpen ? "Hide details" : "View details"}</button>
                <button type="button" title="Duplicate technique" onClick={() => duplicate(t.id)}>Duplicate</button>
                <button type="button" title="Remove technique" onClick={() => remove(t.id)}>Remove</button>
              </div>
            </div>
            {isOpen && (
              <div className="sheet-entry-body">
                <div className="sheet-field-meta">
                  <label>Category
                    <select value={t.categoryId ?? ""} onChange={(e) => update(t.id, { categoryId: e.target.value || undefined })}>
                      <option value="">—</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label>Rank / grade<input value={t.rank ?? ""} onChange={(e) => update(t.id, { rank: e.target.value })} /></label>
                </div>
                <label>Description<textarea rows={2} value={t.description ?? ""} onChange={(e) => update(t.id, { description: e.target.value })} /></label>
                <label>Requirements<input value={t.requirements ?? ""} onChange={(e) => update(t.id, { requirements: e.target.value })} /></label>
                <label>Effects<input value={t.effects ?? ""} onChange={(e) => update(t.id, { effects: e.target.value })} /></label>
                <label>Notes<textarea rows={2} value={t.notes ?? ""} onChange={(e) => update(t.id, { notes: e.target.value })} /></label>
                <h4>Custom properties</h4>
                <FieldList fields={t.properties} onChange={(properties) => update(t.id, { properties })} addLabel="Add custom property" />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
