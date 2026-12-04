import { FIELD_TYPES, type SheetField, type SheetFieldType, newId, reindex, sorted } from "./sheetModel";

// Renders a value editor appropriate for the field type.
export function FieldValueInput({ field, onChange }: { field: SheetField; onChange: (value: unknown) => void }) {
  const type = field.fieldType;
  if (type === "boolean") {
    return (
      <label className="checkbox-row">
        <input type="checkbox" checked={field.value === true} onChange={(e) => onChange(e.target.checked)} />
        {field.value === true ? "Yes" : "No"}
      </label>
    );
  }
  if (type === "number") {
    const raw = typeof field.value === "number" ? field.value : field.value === "" || field.value == null ? "" : Number(field.value);
    return <input type="number" value={raw === "" || Number.isNaN(raw) ? "" : raw} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
  }
  if (type === "longText") {
    return <textarea rows={3} value={field.value == null ? "" : String(field.value)} onChange={(e) => onChange(e.target.value)} />;
  }
  if (type === "select") {
    const options = field.options ?? [];
    return (
      <select value={field.value == null ? "" : String(field.value)} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    );
  }
  return <input type="text" value={field.value == null ? "" : String(field.value)} onChange={(e) => onChange(e.target.value)} />;
}

export interface FieldListProps {
  fields: SheetField[];
  onChange: (fields: SheetField[]) => void;
  // Move a field to another section (only when sectionOptions provided).
  sectionOptions?: Array<{ id: string; name: string }>;
  currentSectionId?: string;
  onMoveField?: (field: SheetField, targetSectionId: string) => void;
  allowAdd?: boolean;
  addLabel?: string;
  sectionIdForNew?: string;
}

export function FieldList({ fields, onChange, sectionOptions, currentSectionId, onMoveField, allowAdd = true, addLabel = "Add field", sectionIdForNew }: FieldListProps) {
  const list = sorted(fields);

  function update(id: string, patch: Partial<SheetField>) {
    onChange(reindex(list.map((f) => (f.id === id ? { ...f, ...patch } : f))));
  }
  function remove(id: string) {
    if (!window.confirm("Remove this field? This cannot be undone.")) return;
    onChange(reindex(list.filter((f) => f.id !== id)));
  }
  function move(id: string, dir: -1 | 1) {
    const i = list.findIndex((f) => f.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(reindex(next));
  }
  function add() {
    const field: SheetField = { id: newId(), name: "New field", fieldType: "text", value: "", order: list.length, source: "manual", sectionId: sectionIdForNew ?? currentSectionId };
    onChange(reindex([...list, field]));
  }

  return (
    <div className="sheet-field-list">
      {list.length === 0 && <p className="rules-note">No fields yet.</p>}
      {list.map((field) => (
        <div className="sheet-field" key={field.id}>
          <div className="sheet-field-head">
            <input aria-label="Field name" className="sheet-field-name" value={field.name} onChange={(e) => update(field.id, { name: e.target.value })} />
            <select aria-label="Field type" value={field.fieldType} onChange={(e) => update(field.id, { fieldType: e.target.value as SheetFieldType })}>
              {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <div className="sheet-field-controls">
              <button type="button" title="Move up" onClick={() => move(field.id, -1)}>↑</button>
              <button type="button" title="Move down" onClick={() => move(field.id, 1)}>↓</button>
              <button type="button" title="Remove field" onClick={() => remove(field.id)}>✕</button>
            </div>
          </div>

          <div className="sheet-field-value">
            {field.source === "calculated" ? (
              <span className="sheet-calculated-value" title="Automatically calculated">
                <strong>{field.value == null || field.value === "" ? "—" : String(field.value)}</strong>
                <small> (calculated{field.formula ? ` · ${field.formula}` : ""})</small>
              </span>
            ) : (
              <FieldValueInput field={field} onChange={(value) => update(field.id, { value })} />
            )}
          </div>
          {field.source === "calculated" && (field.contributingFieldIds?.length ?? 0) > 0 && (
            <small className="rules-note">Contributing fields: {field.contributingFieldIds!.map((cid) => list.find((f) => f.id === cid)?.name ?? cid).join(", ")}</small>
          )}

          {field.fieldType === "select" && (
            <div className="sheet-field-options">
              <small>Options (configurable):</small>
              {(field.options ?? []).map((opt, idx) => (
                <span key={opt.id} className="sheet-option-row">
                  <input value={opt.label} onChange={(e) => { const options = [...(field.options ?? [])]; options[idx] = { ...opt, label: e.target.value }; update(field.id, { options }); }} />
                  <button type="button" title="Remove option" onClick={() => update(field.id, { options: (field.options ?? []).filter((o) => o.id !== opt.id) })}>✕</button>
                </span>
              ))}
              <button type="button" onClick={() => update(field.id, { options: [...(field.options ?? []), { id: newId(), label: `Option ${(field.options?.length ?? 0) + 1}` }] })}>Add option</button>
            </div>
          )}

          <div className="sheet-field-meta">
            <input aria-label="Description / notes" placeholder="Description / notes (optional)" value={field.description ?? ""} onChange={(e) => update(field.id, { description: e.target.value })} />
            <input aria-label="Category" placeholder="Category (optional)" value={field.category ?? ""} onChange={(e) => update(field.id, { category: e.target.value })} />
            <label className="checkbox-row">
              <input type="checkbox" checked={field.source === "calculated"} onChange={(e) => update(field.id, { source: e.target.checked ? "calculated" : "manual" })} />
              Calculated value
            </label>
            {field.source === "calculated" && (
              <input aria-label="Formula / rule" placeholder="Rule / formula + contributing fields (optional)" value={field.formula ?? ""} onChange={(e) => update(field.id, { formula: e.target.value })} />
            )}
            {sectionOptions && onMoveField && (
              <label className="sheet-move-field">
                Section
                <select aria-label="Move to section" value={field.sectionId ?? currentSectionId ?? ""} onChange={(e) => onMoveField(field, e.target.value)}>
                  {sectionOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            )}
          </div>
        </div>
      ))}
      {allowAdd && <button type="button" className="secondary-button" onClick={add}>{addLabel}</button>}
    </div>
  );
}
