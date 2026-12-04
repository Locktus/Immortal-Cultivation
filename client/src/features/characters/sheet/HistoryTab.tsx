import { useMemo, useState } from "react";
import { type CharacterSheetData, type SheetHistoryEntry, newId, reindex } from "./sheetModel";

export interface AutoHistoryEvent {
  id: string;
  eventType: string;
  description: string;
  createdAt: string;
  userId?: string;
  previousData?: unknown;
  newData?: unknown;
}

interface MergedEntry {
  id: string;
  title: string;
  description?: string;
  date: string;
  category?: string;
  author?: string;
  relatedElement?: string;
  source: "manual" | "automatic";
  eventType?: string;
  manualRef?: SheetHistoryEntry;
}

export function HistoryTab({ sheet, onChange, autoEvents }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void; autoEvents: AutoHistoryEvent[] }) {
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const manual = sheet.history;

  function setManual(next: SheetHistoryEntry[]) { onChange({ ...sheet, history: next }); }

  function addManual() {
    const entry: SheetHistoryEntry = { id: newId(), title: "New entry", date: new Date().toISOString(), source: "manual", order: manual.length };
    setManual(reindex([...manual, entry]));
  }
  function updateManual(id: string, patch: Partial<SheetHistoryEntry>) { setManual(manual.map((h) => (h.id === id ? { ...h, ...patch } : h))); }
  function removeManual(id: string) {
    if (!window.confirm("Remove this history entry? This cannot be undone.")) return;
    setManual(reindex(manual.filter((h) => h.id !== id)));
  }

  const merged: MergedEntry[] = useMemo(() => {
    const fromManual: MergedEntry[] = manual.map((h) => ({ id: `m-${h.id}`, title: h.title, description: h.description, date: h.date, category: h.category, author: h.author, relatedElement: h.relatedElement, source: "manual", manualRef: h }));
    const fromAuto: MergedEntry[] = autoEvents.map((e) => ({ id: `a-${e.id}`, title: e.description, description: e.eventType, date: e.createdAt, category: e.eventType, author: e.userId, source: "automatic", eventType: e.eventType }));
    return [...fromManual, ...fromAuto];
  }, [manual, autoEvents]);

  const categories = useMemo(() => Array.from(new Set(merged.map((m) => m.category).filter(Boolean) as string[])).sort(), [merged]);

  const q = search.trim().toLowerCase();
  const visible = merged
    .filter((m) => (!q || [m.title, m.description, m.category, m.author, m.relatedElement].some((v) => (v ?? "").toLowerCase().includes(q))) && (!filterCategory || m.category === filterCategory))
    .sort((a, b) => { const d = new Date(a.date).getTime() - new Date(b.date).getTime(); return sortDir === "asc" ? d : -d; });

  return (
    <div className="sheet-tab-panel">
      <div className="sheet-toolbar"><h3>History</h3><button type="button" className="primary-button" onClick={addManual}>Add history entry</button></div>
      <div className="sheet-filters">
        <input aria-label="Search history" placeholder="Search or filter entries" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by category" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Sort order" value={sortDir} onChange={(e) => setSortDir(e.target.value as "asc" | "desc")}>
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first (chronological)</option>
        </select>
      </div>
      <p className="rules-note">Automatically recorded events are append-only and not rewritten; manual entries can be edited. Automatic entries come from the server; manual entries are yours.</p>

      {visible.length === 0 && <p className="rules-note">No history entries yet.</p>}

      {visible.map((m) => m.source === "manual" && m.manualRef ? (
        <section className="sheet-section sheet-entry sheet-history-manual" key={m.id}>
          <div className="sheet-section-head">
            <span className="sheet-badge">Manual</span>
            <input aria-label="Title" value={m.manualRef.title} onChange={(e) => updateManual(m.manualRef!.id, { title: e.target.value })} />
            <button type="button" title="Remove entry" onClick={() => removeManual(m.manualRef!.id)}>Remove</button>
          </div>
          <div className="sheet-field-meta">
            <label>Date/time<input type="datetime-local" value={toLocalInput(m.manualRef.date)} onChange={(e) => updateManual(m.manualRef!.id, { date: e.target.value ? new Date(e.target.value).toISOString() : m.manualRef!.date })} /></label>
            <label>Category<input value={m.manualRef.category ?? ""} onChange={(e) => updateManual(m.manualRef!.id, { category: e.target.value })} /></label>
            <label>Author<input value={m.manualRef.author ?? ""} onChange={(e) => updateManual(m.manualRef!.id, { author: e.target.value })} /></label>
            <label>Related element<input value={m.manualRef.relatedElement ?? ""} onChange={(e) => updateManual(m.manualRef!.id, { relatedElement: e.target.value })} /></label>
          </div>
          <label>Description<textarea rows={2} value={m.manualRef.description ?? ""} onChange={(e) => updateManual(m.manualRef!.id, { description: e.target.value })} /></label>
        </section>
      ) : (
        <section className="sheet-section sheet-entry sheet-history-auto" key={m.id}>
          <span className="sheet-badge sheet-badge-auto">Automatic{m.eventType ? ` · ${m.eventType}` : ""}</span>
          <strong>{m.title}</strong>
          <small>{new Date(m.date).toLocaleString()}{m.author ? ` · ${m.author}` : ""}</small>
          <p>{m.description}</p>
        </section>
      ))}
    </div>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
