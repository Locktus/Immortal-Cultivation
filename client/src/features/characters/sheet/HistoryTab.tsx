import { useMemo, useState } from "react";
import { type CharacterSheetData, type SheetHistoryEntry, newId, reindex } from "./sheetModel";

// The History tab is the character's own bibliography & personal journey:
// authored biography/backstory and dated journey notes in the character's
// (or GM's) words. It is NOT account/sheet-change history — server-recorded
// change events are a separate system record and are intentionally not shown
// here. Entries stay in `sheet.history` (schema key `history`) so existing
// authored entries keep working with no migration.
export function HistoryTab({ sheet, onChange }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void }) {
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const entries = sheet.history;

  function setEntries(next: SheetHistoryEntry[]) { onChange({ ...sheet, history: next }); }

  function addEntry(category: string, title: string) {
    const entry: SheetHistoryEntry = { id: newId(), title, date: new Date().toISOString(), category, source: "manual", order: entries.length };
    setEntries(reindex([...entries, entry]));
  }
  function updateEntry(id: string, patch: Partial<SheetHistoryEntry>) { setEntries(entries.map((h) => (h.id === id ? { ...h, ...patch } : h))); }
  function removeEntry(id: string) {
    if (!window.confirm("Remove this journey entry? This cannot be undone.")) return;
    setEntries(reindex(entries.filter((h) => h.id !== id)));
  }

  const categories = useMemo(() => Array.from(new Set(entries.map((h) => h.category).filter(Boolean) as string[])).sort(), [entries]);

  const q = search.trim().toLowerCase();
  const visible = entries
    .filter((h) => (!q || [h.title, h.description, h.category, h.author, h.relatedElement].some((v) => (v ?? "").toLowerCase().includes(q))) && (!filterCategory || h.category === filterCategory))
    .sort((a, b) => { const d = new Date(a.date).getTime() - new Date(b.date).getTime(); return sortDir === "asc" ? d : -d; });

  return (
    <div className="sheet-tab-panel">
      <div className="sheet-toolbar">
        <h3>Bibliography &amp; Personal Journey</h3>
        <span>
          <button type="button" className="secondary-button" onClick={() => addEntry("Biography", "New biography entry")}>Add biography entry</button>{" "}
          <button type="button" className="primary-button" onClick={() => addEntry("Journey", "New journey entry")}>Add journey entry</button>
        </span>
      </div>
      <div className="sheet-filters">
        <input aria-label="Search bibliography and journey" placeholder="Search your character's story…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by kind" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All kinds</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Sort order" value={sortDir} onChange={(e) => setSortDir(e.target.value as "asc" | "desc")}>
          <option value="asc">Oldest first (chronological)</option>
          <option value="desc">Newest first</option>
        </select>
      </div>
      <p className="rules-note">This is your character&apos;s own record — their biography (backstory and life so far), personal journey, milestones, and notes, in their own words. It is not your account or sheet-change history; server-recorded changes are kept separately and are not shown here.</p>

      {visible.length === 0 && <p className="rules-note">No bibliography or journey entries yet. Add a biography entry for who your character was, or journey entries for what they have lived and learned.</p>}

      {visible.map((entry) => (
        <section className="sheet-section sheet-entry sheet-history-entry" key={entry.id}>
          <div className="sheet-section-head">
            <input aria-label="Title" value={entry.title} onChange={(e) => updateEntry(entry.id, { title: e.target.value })} />
            <button type="button" title="Remove entry" onClick={() => removeEntry(entry.id)}>Remove</button>
          </div>
          <div className="sheet-field-meta">
            <label>Story date<input type="datetime-local" value={toLocalInput(entry.date)} onChange={(e) => updateEntry(entry.id, { date: e.target.value ? new Date(e.target.value).toISOString() : entry.date })} /></label>
            <label>Kind<input placeholder="Biography, Journey, Milestone, Note…" value={entry.category ?? ""} onChange={(e) => updateEntry(entry.id, { category: e.target.value })} /></label>
            <label>Written by<input placeholder="e.g. the character, the GM…" value={entry.author ?? ""} onChange={(e) => updateEntry(entry.id, { author: e.target.value })} /></label>
            <label>Related person, place, or element<input value={entry.relatedElement ?? ""} onChange={(e) => updateEntry(entry.id, { relatedElement: e.target.value })} /></label>
          </div>
          <label>Entry<textarea rows={4} value={entry.description ?? ""} onChange={(e) => updateEntry(entry.id, { description: e.target.value })} /></label>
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
