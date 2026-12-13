import { useState } from "react";
import { newId, type CharacterSheetData, type CoreStatsData, type CoreStatTracker } from "./sheetModel";

// The standard character sheet. Edit these lists to change what every character has.
const NUMBERS = ["Strength", "Agility", "Willpower", "Soul Level", "Lifespan", "Max Lifespan", "CP", "Max CP", "Spirit Stones", "Crowns"];
const RANKS = ["Physical Damage", "Defence", "Stamina", "Attack Speed", "Movement Speed", "Spirit Energy", "Spirit Control", "Soul Defense", "Soul Strength"];
const TALENTS = ["Martial Arts", "Weapon Speciality", "Spells", "Movement", "Artifact Forging", "Talisman", "Alchemy", "Cultivation", "Comprehension"];
const NOTES = ["Ancestry", "Background", "Physique", "Achievements", "Traits"];
const PROGRESS = ["Cultivation Realm", "Body Realm", "Artifact Forging", "Talisman", "Alchemy"];

// Calculated starting values (from the rules engine) used to seed a new core block.
export interface StartingValues { strength?: number; agility?: number; willpower?: number; }

function readCore(sheet: CharacterSheetData, starting?: StartingValues): CoreStatsData {
  const saved = sheet.metadata?.core as CoreStatsData | undefined;
  if (!saved || typeof saved !== "object") {
    return {
      numbers: { Strength: starting?.strength ?? 0, Agility: starting?.agility ?? 0, Willpower: starting?.willpower ?? 0 },
      text: {},
      trackers: PROGRESS.map((name) => ({ id: name, name, rank: "", current: 0, max: 100 }))
    };
  }
  return {
    numbers: saved.numbers && typeof saved.numbers === "object" ? saved.numbers : {},
    text: saved.text && typeof saved.text === "object" ? saved.text : {},
    trackers: Array.isArray(saved.trackers)
      ? saved.trackers.map((t) => ({ id: t.id ?? newId(), name: t.name ?? "", rank: t.rank ?? "", current: t.current ?? 0, max: t.max ?? 100 }))
      : []
  };
}

export function CoreStats({ sheet, onChange, starting }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void; starting?: StartingValues }) {
  const core = readCore(sheet, starting);
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const save = (patch: Partial<CoreStatsData>) => onChange({ ...sheet, metadata: { ...sheet.metadata, core: { ...core, ...patch } } });
  const setNumber = (name: string, value: number) => save({ numbers: { ...core.numbers, [name]: value } });
  const setText = (name: string, value: string) => save({ text: { ...core.text, [name]: value } });
  const setTracker = (id: string, patch: Partial<CoreStatTracker>) => save({ trackers: core.trackers.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  function stepper(name: string) {
    const value = core.numbers[name] ?? 0;
    return (
      <label className="core-cell" key={name}>{name}
        <span className="core-row">
          <button type="button" aria-label={`Lower ${name}`} onClick={() => setNumber(name, value - 1)}>−</button>
          <input type="number" value={value} onChange={(e) => setNumber(name, Number(e.target.value))} />
          <button type="button" aria-label={`Raise ${name}`} onClick={() => setNumber(name, value + 1)}>+</button>
        </span>
      </label>
    );
  }

  function gain(t: CoreStatTracker, sign: 1 | -1) {
    const raw = Number(amounts[t.id]);
    const amount = Number.isFinite(raw) ? Math.abs(raw) : 0;
    setTracker(t.id, { current: Math.max(0, Math.round((t.current + sign * amount) * 100) / 100) });
    setAmounts({ ...amounts, [t.id]: "" });
  }

  return (
    <>
      <section className="sheet-section"><h3>Attributes and resources</h3><div className="core-grid">{NUMBERS.map(stepper)}</div></section>

      <section className="sheet-section"><h3>Cultivation and proficiency</h3>
        {core.trackers.map((t) => (
          <div className="core-tracker" key={t.id}>
            <div className="core-row">
              <input aria-label="Name" value={t.name} onChange={(e) => setTracker(t.id, { name: e.target.value })} />
              <input aria-label={`${t.name} rank`} placeholder="Rank or stage" value={t.rank} onChange={(e) => setTracker(t.id, { rank: e.target.value })} />
              <button type="button" aria-label={`Remove ${t.name}`} onClick={() => { if (window.confirm(`Remove "${t.name}"?`)) save({ trackers: core.trackers.filter((x) => x.id !== t.id) }); }}>✕</button>
            </div>
            <progress value={t.current} max={t.max || 1} />
            <div className="core-row">
              <input type="number" aria-label={`${t.name} current`} value={t.current} onChange={(e) => setTracker(t.id, { current: Number(e.target.value) })} />
              <span>/</span>
              <input type="number" aria-label={`${t.name} needed`} value={t.max} onChange={(e) => setTracker(t.id, { max: Number(e.target.value) })} />
              <input type="number" aria-label={`${t.name} amount to add or remove`} placeholder="Amount" value={amounts[t.id] ?? ""} onChange={(e) => setAmounts({ ...amounts, [t.id]: e.target.value })} />
              <button type="button" onClick={() => gain(t, 1)}>Add</button>
              <button type="button" onClick={() => gain(t, -1)}>Subtract</button>
            </div>
            {t.max > 0 && t.current >= t.max && <small>Threshold reached. Set the new rank and target.</small>}
          </div>
        ))}
        <button type="button" className="secondary-button" onClick={() => save({ trackers: [...core.trackers, { id: newId(), name: "New art", rank: "Untrained", current: 0, max: 100 }] })}>Add art or skill</button>
      </section>

      <section className="sheet-section"><h3>Combat attributes</h3>
        <datalist id="core-ranks"><option value="Snail" /><option value="Inferior" /><option value="Below Average" /><option value="Average" /></datalist>
        <div className="core-grid">{RANKS.map((name) => <label className="core-cell" key={name}>{name}<input list="core-ranks" value={core.text[name] ?? ""} onChange={(e) => setText(name, e.target.value)} /></label>)}</div>
      </section>

      <section className="sheet-section"><h3>Talents</h3><div className="core-grid">{TALENTS.map(stepper)}</div></section>

      <section className="sheet-section"><h3>Background and traits</h3>
        {NOTES.map((name) => <label className="core-cell" key={name}>{name}<textarea rows={2} value={core.text[name] ?? ""} onChange={(e) => setText(name, e.target.value)} /></label>)}
      </section>
    </>
  );
}
