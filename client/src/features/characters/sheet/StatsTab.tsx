import { CoreStats, type StartingValues } from "./CoreStats";
import { FieldList } from "./SheetField";
import { type CharacterSheetData, type SheetField, type SheetSection, newId, reindex, sorted } from "./sheetModel";

export function StatsTab({ sheet, onChange, starting }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void; starting?: StartingValues }) {
  const sections = sorted(sheet.sections);
  const sectionOptions = sections.map((s) => ({ id: s.id, name: s.name }));

  function setSections(next: SheetSection[]) { onChange({ ...sheet, sections: next }); }

  function addSection() {
    const section: SheetSection = { id: newId(), name: `Section ${sections.length + 1}`, order: sections.length, fields: [] };
    setSections(reindex([...sections, section]));
  }
  function updateSection(id: string, patch: Partial<SheetSection>) {
    setSections(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }
  function removeSection(id: string) {
    const target = sections.find((s) => s.id === id);
    if (!window.confirm(`Remove section "${target?.name ?? ""}" and its fields? This cannot be undone.`)) return;
    setSections(reindex(sections.filter((s) => s.id !== id)));
  }
  function moveSection(id: string, dir: -1 | 1) {
    const i = sections.findIndex((s) => s.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    setSections(reindex(next));
  }
  function setFields(sectionId: string, fields: SheetField[]) {
    updateSection(sectionId, { fields });
  }
  function moveField(field: SheetField, targetSectionId: string) {
    if (field.sectionId === targetSectionId) return;
    const next = sections.map((s) => ({ ...s, fields: s.fields.filter((f) => f.id !== field.id) }));
    const target = next.find((s) => s.id === targetSectionId);
    if (target) target.fields = [...target.fields, { ...field, sectionId: targetSectionId }];
    setSections(next.map((s) => ({ ...s, fields: reindex(s.fields) })));
  }

  // ---- Resources ----
  const resources = sorted(sheet.resources);
  function setResources(next: typeof sheet.resources) { onChange({ ...sheet, resources: next }); }
  function addResource() {
    setResources(reindex([...resources, { id: newId(), name: `Resource ${resources.length + 1}`, current: 0, order: resources.length }]));
  }

  return (
    <div className="sheet-tab-panel">
      <CoreStats sheet={sheet} onChange={onChange} starting={starting} />

      <div className="sheet-toolbar">
        <h3>Custom sections</h3>
        <button type="button" className="secondary-button" onClick={addSection}>Add section</button>
      </div>

      {sections.length === 0 && <p className="rules-note">No custom sections yet. Add a section, then add attributes/statistics or custom fields. Nothing is hardcoded.</p>}

      {sections.map((section) => (
        <section className="sheet-section sheet-custom-section" key={section.id}>
          <div className="sheet-section-head">
            <input aria-label="Section name" className="sheet-section-name" value={section.name} onChange={(e) => updateSection(section.id, { name: e.target.value })} />
            <div className="sheet-field-controls">
              <button type="button" title="Move section up" onClick={() => moveSection(section.id, -1)}>↑</button>
              <button type="button" title="Move section down" onClick={() => moveSection(section.id, 1)}>↓</button>
              <button type="button" title="Remove section" onClick={() => removeSection(section.id)}>Remove section</button>
            </div>
          </div>
          <input aria-label="Section description" className="sheet-section-desc" placeholder="Section description (optional)" value={section.description ?? ""} onChange={(e) => updateSection(section.id, { description: e.target.value })} />
          <FieldList
            fields={section.fields}
            onChange={(fields) => setFields(section.id, fields)}
            sectionOptions={sectionOptions}
            currentSectionId={section.id}
            sectionIdForNew={section.id}
            onMoveField={moveField}
            addLabel="Add statistic / custom field"
          />
        </section>
      ))}

      <section className="sheet-section sheet-custom-section">
        <div className="sheet-section-head"><h3>Resources</h3><button type="button" className="secondary-button" onClick={addResource}>Add resource</button></div>
        {resources.length === 0 && <p className="rules-note">No resources. Add any resource (no fixed list).</p>}
        {resources.map((r, idx) => (
          <div className="sheet-resource-row" key={r.id}>
            <input aria-label="Resource name" value={r.name} onChange={(e) => setResources(resources.map((x) => x.id === r.id ? { ...x, name: e.target.value } : x))} />
            <label>Current <input type="number" value={r.current} onChange={(e) => setResources(resources.map((x) => x.id === r.id ? { ...x, current: Number(e.target.value) } : x))} /></label>
            <label>Max <input type="number" value={r.max ?? ""} placeholder="∞" onChange={(e) => setResources(resources.map((x) => x.id === r.id ? { ...x, max: e.target.value === "" ? undefined : Number(e.target.value) } : x))} /></label>
            <button type="button" title="Move up" onClick={() => { const n = [...resources]; if (idx > 0) { [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; setResources(reindex(n)); } }}>↑</button>
            <button type="button" title="Move down" onClick={() => { const n = [...resources]; if (idx < n.length - 1) { [n[idx + 1], n[idx]] = [n[idx], n[idx + 1]]; setResources(reindex(n)); } }}>↓</button>
            <button type="button" title="Remove resource" onClick={() => { if (window.confirm(`Remove resource "${r.name}"?`)) setResources(reindex(resources.filter((x) => x.id !== r.id))); }}>✕</button>
          </div>
        ))}
      </section>
    </div>
  );
}
