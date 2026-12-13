import { useState } from "react";
import { newId, type CharacterSheetData, type CoreStatsData, type CoreStatTracker } from "./sheetModel";

// Read-only view assembled by CharacterSheet from the shared rules engine
// (creation-calculation preview) plus stored progression/combat/identity data.
export interface DerivedStatsView {
  strength?: number; agility?: number; willpower?: number;
  stamina?: number; physicalDamage?: number; defense?: number;
  attackSpeed?: number; movementSpeed?: number;
  spiritEnergy?: number; spiritEnergyControl?: number;
  soulDefense?: number; soulStrength?: number; soulTrack?: number;
  talents?: Record<string, number>;
  weaponSpecialtySteps?: number;
  remainingCP?: number; realmBonus?: number;
}

export interface CharacterStatsView {
  derived?: DerivedStatsView;
  ancestry?: string; background?: string; physique?: string;
  age?: string; status?: string; description?: string; appearance?: string;
  path?: string; cultivationChoice?: string; startingTechnique?: string; weapon?: string;
  insight?: number; xp?: number; stage?: string; stageXPProgress?: number;
  spiritDCR?: string; bodyDCR?: string; vitalityEnergy?: string;
  realm?: string; realmStage?: string; rulesVersion?: string;
  currentStamina?: number; currentSE?: number; currentSoul?: number; vitalCharges?: string;
}

// Manually tracked resource balances (not calculated by the rules engine).
const MANUAL_NUMBERS = ["Spirit Stones", "Crowns"];
const MANUAL_TEXT = ["Achievements", "Traits"];
const PROGRESS = ["Cultivation Realm", "Body Realm", "Artifact Forging", "Talisman", "Alchemy"];

// Rulebook talent scale (Ch.4): Inferior, Average, Superior, Supreme, Saint, God.
const TALENT_RANKS = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"];
const TALENTS: Array<[string, string]> = [
  ["Martial Art", "martialArt"], ["Spells", "spells"], ["Movement", "movement"],
  ["Artifact Forging", "artifactForging"], ["Talisman", "talisman"], ["Alchemy", "alchemy"],
  ["Cultivation", "cultivation"], ["Comprehension", "comprehension"]
];
// Rulebook stat ranks 1-7 (Ch.4): Inferior .. Invincible at the Same Level.
const STAT_RANK_NAMES = ["Inferior", "Below Average", "Average", "Above Average", "Superior", "Supreme", "Invincible at the Same Level"];

function attributeRank(value: number): string {
  const rank = Math.floor(value);
  const name = STAT_RANK_NAMES[rank - 1];
  return `Rank ${rank}${value % 1 ? "½" : ""}${name ? ` (${name})` : ""}`;
}
function talentRank(value: number): string {
  const rank = Math.min(Math.floor(value), TALENT_RANKS.length - 1);
  return `${TALENT_RANKS[rank]}${value % 1 ? " (+½)" : ""}`;
}
function show(value: string | number | undefined, fallback = "Unavailable"): string {
  return value === undefined || value === "" ? fallback : String(value);
}
function pool(current: number | undefined, max: number | undefined): string {
  if (current === undefined) return show(max);
  return max === undefined ? String(current) : `${current} / ${max}`;
}

// Reads only the manual slice of `sheet.metadata.core`; any derived-bound keys
// stored by older versions are ignored here and dropped on the next save.
function readCore(sheet: CharacterSheetData): CoreStatsData {
  const saved = sheet.metadata?.core as Partial<CoreStatsData> | undefined;
  const numbers: Record<string, number> = {};
  for (const name of MANUAL_NUMBERS) {
    const v = saved?.numbers?.[name];
    if (typeof v === "number" && Number.isFinite(v)) numbers[name] = v;
  }
  const text: Record<string, string> = {};
  for (const name of MANUAL_TEXT) {
    const v = saved?.text?.[name];
    if (typeof v === "string") text[name] = v;
  }
  const trackers = Array.isArray(saved?.trackers)
    ? saved.trackers.map((t) => ({ id: t.id ?? newId(), name: t.name ?? "", rank: t.rank ?? "", current: t.current ?? 0, max: t.max ?? 100 }))
    : PROGRESS.map((name) => ({ id: name, name, rank: "", current: 0, max: 100 }));
  return { numbers, text, trackers };
}

export function CoreStats({ sheet, onChange, view }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void; view?: CharacterStatsView }) {
  const core = readCore(sheet);
  const d = view?.derived;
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

  function derivedCell(label: string, value: string) {
    return <div className="core-cell" key={label}><span>{label}</span><strong className="core-value">{value}</strong></div>;
  }

  function gain(t: CoreStatTracker, sign: 1 | -1) {
    const raw = Number(amounts[t.id]);
    const amount = Number.isFinite(raw) ? Math.abs(raw) : 0;
    setTracker(t.id, { current: Math.max(0, Math.round((t.current + sign * amount) * 100) / 100) });
    setAmounts({ ...amounts, [t.id]: "" });
  }

  const combat: Array<[string, string]> = [
    ["Stamina", pool(view?.currentStamina, d?.stamina)],
    ["Physical Damage", show(d?.physicalDamage)],
    ["Defense", show(d?.defense)],
    ["Attack Speed", show(d?.attackSpeed)],
    ["Movement Speed", show(d?.movementSpeed)],
    ["Spirit Energy (pool)", pool(view?.currentSE, d?.spiritEnergy)],
    ["Spirit Energy Control", show(d?.spiritEnergyControl)],
    ["Soul Defense", show(d?.soulDefense)],
    ["Soul Strength", show(d?.soulStrength)],
    ["Soul Track", pool(view?.currentSoul, d?.soulTrack)],
    ["Vital charges", show(view?.vitalCharges, "—")]
  ];

  return (
    <>
      <section className="sheet-section"><h3>Attributes and resources</h3>
        <p className="rules-note">Attributes, combat attributes, and talents are calculated by the rules engine from your creation choices — change them through Edit Character. Resource balances below are tracked here.</p>
        <div className="core-grid">
          {derivedCell("Strength", d?.strength === undefined ? "Unavailable" : attributeRank(d.strength))}
          {derivedCell("Agility", d?.agility === undefined ? "Unavailable" : attributeRank(d.agility))}
          {derivedCell("Willpower", d?.willpower === undefined ? "Unavailable" : attributeRank(d.willpower))}
          {derivedCell("Character Points remaining", show(d?.remainingCP))}
          {derivedCell("Realm Bonus", show(d?.realmBonus))}
          {MANUAL_NUMBERS.map(stepper)}
        </div>
      </section>

      <section className="sheet-section"><h3>Cultivation and proficiency</h3>
        <div className="core-grid">
          {derivedCell("Realm", show(view?.realm, "Not set"))}
          {derivedCell("Stage", show(view?.realmStage, "Not set"))}
          {derivedCell("Insight", show(view?.insight, "0"))}
          {derivedCell("XP", show(view?.xp, "0"))}
          {derivedCell("Stage XP progress", show(view?.stageXPProgress, "0"))}
          {derivedCell("Spirit DCR", show(view?.spiritDCR))}
          {derivedCell("Body DCR", show(view?.bodyDCR))}
          {derivedCell("Vital Energy", show(view?.vitalityEnergy))}
          {derivedCell("Rules version", show(view?.rulesVersion, "Unknown"))}
        </div>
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
        <div className="core-grid">{combat.map(([label, value]) => derivedCell(label, value))}</div>
      </section>

      <section className="sheet-section"><h3>Talents</h3>
        <div className="core-grid">
          {TALENTS.map(([label, key]) => derivedCell(label, d?.talents ? talentRank(d.talents[key] ?? 0) : "Unavailable"))}
          {derivedCell("Weapon Specialty", d?.weaponSpecialtySteps === undefined ? "Unavailable" : talentRank(d.weaponSpecialtySteps))}
        </div>
      </section>

      <section className="sheet-section"><h3>Background and traits</h3>
        <div className="core-grid">
          {derivedCell("Ancestry", show(view?.ancestry, "None selected"))}
          {derivedCell("Background", show(view?.background, "None selected"))}
          {derivedCell("Physique", show(view?.physique, "None selected"))}
          {derivedCell("Age", show(view?.age, "Not provided"))}
          {derivedCell("Status", show(view?.status, "Draft"))}
          {derivedCell("Cultivation path", show(view?.path))}
          {derivedCell("Cultivation technique or manual", show(view?.cultivationChoice, "Not selected"))}
          {derivedCell("Starting technique", show(view?.startingTechnique, "Not selected"))}
          {derivedCell("Weapon or tool", show(view?.weapon, "Not selected"))}
          {derivedCell("Description", show(view?.description, "Not provided"))}
          {derivedCell("Appearance", show(view?.appearance, "Not provided"))}
        </div>
        {MANUAL_TEXT.map((name) => <label className="core-cell" key={name}>{name}<textarea rows={2} value={core.text[name] ?? ""} onChange={(e) => setText(name, e.target.value)} /></label>)}
      </section>
    </>
  );
}
