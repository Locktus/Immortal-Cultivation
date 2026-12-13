import { useState } from "react";
import { newId, type CharacterSheetData, type CoreStatsData, type CoreStatTracker } from "./sheetModel";

// Read-only base view assembled by CharacterSheet from the shared rules engine
// (creation-calculation preview) plus stored progression/combat/identity data.
// Every value shown here is a BASE: the effective sheet value is base +
// the character's own adjustment (sheet.metadata.core.adjustments), so stats
// stay one consistent sheet while remaining fully adjustable in play.
export interface DerivedStatsView {
  strength?: number; agility?: number; willpower?: number;
  stamina?: number; physicalDamage?: number; defense?: number;
  attackSpeed?: number; movementSpeed?: number;
  spiritEnergy?: number; spiritEnergyControl?: number;
  soulDefense?: number; soulStrength?: number; soulTrack?: number;
  talents?: Record<string, number>;
  weaponSpecialtySteps?: number;
  realmBonus?: number;
}

export interface CharacterStatsView {
  derived?: DerivedStatsView;
  ancestry?: string; background?: string; physique?: string;
  ancestryOptions?: string[]; backgroundOptions?: string[]; physiqueOptions?: string[];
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
function numRecord(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val === "number" && Number.isFinite(val)) out[k] = val;
  }
  return out;
}
function strRecord(v: unknown): Record<string, string> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val === "string") out[k] = val;
  }
  return out;
}

// Reads only the manual slice of `sheet.metadata.core`; any derived-bound keys
// stored by older versions are ignored here and dropped on the next save.
function readCore(sheet: CharacterSheetData): CoreStatsData {
  const saved = sheet.metadata?.core as Partial<CoreStatsData> | undefined;
  const allNumbers = numRecord(saved?.numbers);
  const numbers: Record<string, number> = {};
  for (const name of MANUAL_NUMBERS) if (name in allNumbers) numbers[name] = allNumbers[name];
  const allText = strRecord(saved?.text);
  const text: Record<string, string> = {};
  for (const name of MANUAL_TEXT) if (name in allText) text[name] = allText[name];
  // Only core-attribute, talent, realm-bonus and progression keys still adjust;
  // combat attributes are derived from effective core stats, so any stored
  // combat adjustments from older versions are dropped here.
  const adjKeys = new Set(["strength", "agility", "willpower", "realmBonus", "insight", "xp", "stageXPProgress", "weaponSpecialty", ...TALENTS.map(([, key]) => key)]);
  const adjustments = Object.fromEntries(Object.entries(numRecord(saved?.adjustments)).filter(([k]) => adjKeys.has(k)));
  return {
    numbers,
    text,
    trackers: Array.isArray(saved?.trackers)
      ? saved.trackers.map((t) => ({ id: t.id ?? newId(), name: t.name ?? "", rank: t.rank ?? "", current: t.current ?? 0, max: t.max ?? 100 }))
      : PROGRESS.map((name) => ({ id: name, name, rank: "", current: 0, max: 100 })),
    adjustments,
    currents: numRecord(saved?.currents),
    overrides: strRecord(saved?.overrides)
  };
}

export function CoreStats({ sheet, onChange, view }: { sheet: CharacterSheetData; onChange: (next: CharacterSheetData) => void; view?: CharacterStatsView }) {
  const core = readCore(sheet);
  const d = view?.derived;
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const save = (patch: Partial<CoreStatsData>) => onChange({ ...sheet, metadata: { ...sheet.metadata, core: { ...core, ...patch } } });
  const setNumber = (name: string, value: number) => save({ numbers: { ...core.numbers, [name]: value } });
  const setText = (name: string, value: string) => save({ text: { ...core.text, [name]: value } });
  const setTracker = (id: string, patch: Partial<CoreStatTracker>) => save({ trackers: core.trackers.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
  const setOverride = (key: string, value: string) => save({ overrides: { ...core.overrides, [key]: value } });
  const setCurrent = (key: string, value: number) => save({ currents: { ...core.currents, [key]: value } });

  // Effective value = derived base + this character's adjustment.
  // Core stats cap at Rank 7 (rulebook Ch.4); everything floors at 0.
  function effective(key: string, base: number | undefined, max?: number): number {
    const v = (base ?? 0) + (core.adjustments?.[key] ?? 0);
    return Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(0, v));
  }
  function setEffective(key: string, value: number, base: number | undefined, max?: number) {
    const clamped = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(0, value));
    save({ adjustments: { ...core.adjustments, [key]: clamped - (base ?? 0) } });
  }

  // Combat attributes are derived from the EFFECTIVE core stats (rulebook Ch.4):
  // Stamina = Strength Rank x10 (x15 body path) + creation flat bonuses;
  // Physical Damage/Defense = Strength Rank; Attack/Movement Speed = Agility Rank;
  // Spirit Energy = Willpower Rank x (5 + Realm Bonus); Spirit Energy Control,
  // Soul Defense, Soul Strength = Willpower Rank; Soul Track max = Willpower Rank x10.
  const effStrength = effective("strength", d?.strength, 7);
  const effAgility = effective("agility", d?.agility, 7);
  const effWillpower = effective("willpower", d?.willpower, 7);
  const effRealmBonus = effective("realmBonus", d?.realmBonus);
  const strRank = Math.floor(effStrength);
  const agiRank = Math.floor(effAgility);
  const willRank = Math.floor(effWillpower);
  const staminaMult = view?.path === "Body" ? 15 : 10;
  const flatStamina = d?.stamina !== undefined && d?.strength !== undefined
    ? d.stamina - Math.floor(d.strength) * staminaMult
    : 0;
  const combat = {
    stamina: strRank * staminaMult + flatStamina,
    physicalDamage: strRank,
    defense: strRank,
    attackSpeed: agiRank,
    movementSpeed: agiRank,
    spiritEnergy: willRank * (5 + effRealmBonus),
    spiritEnergyControl: willRank,
    soulDefense: willRank,
    soulStrength: willRank,
    soulTrack: willRank * 10
  };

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

  // Derived stat with +/− adjustment (half-rank steps for ranks): effective value and its base.
  function adjCell(key: string, label: string, base: number | undefined, format: (n: number) => string, step = 1, max?: number) {
    const eff = effective(key, base, max);
    const adj = core.adjustments?.[key] ?? 0;
    return (
      <div className="core-cell" key={key}><span>{label}</span>
        <span className="core-row">
          <button type="button" aria-label={`Lower ${label}`} onClick={() => setEffective(key, eff - step, base, max)}>−</button>
          <strong className="core-value">{format(eff)}</strong>
          <button type="button" aria-label={`Raise ${label}`} onClick={() => setEffective(key, eff + step, base, max)}>+</button>
        </span>
        <small>base {base === undefined ? "Unavailable" : format(base)}{adj !== 0 ? ` · adj ${adj > 0 ? "+" : ""}${adj}` : ""}</small>
      </div>
    );
  }

  // Pool with editable current (damage/healing); maximum is derived from core stats above.
  function poolCell(key: string, label: string, currentView: number | undefined, max: number, from: string) {
    const current = core.currents?.[key] ?? currentView ?? max;
    return (
      <div className="core-cell" key={key}><span>{label}</span>
        <span className="core-row">
          <input type="number" aria-label={`${label} current`} value={current} onChange={(e) => setCurrent(key, Number(e.target.value))} />
          <span>/</span>
          <strong className="core-value">{max}</strong>
        </span>
        <small>derived from {from}</small>
      </div>
    );
  }

  // Editable text whose starting value comes from the derived/stored view.
  function textCell(key: string, label: string, viewValue: string | undefined, listId?: string) {
    return (
      <label className="core-cell" key={key}>{label}
        <input list={listId} value={core.overrides?.[key] ?? viewValue ?? ""} onChange={(e) => setOverride(key, e.target.value)} />
      </label>
    );
  }
  function textAreaCell(key: string, label: string, viewValue: string | undefined) {
    return (
      <label className="core-cell" key={key}>{label}
        <textarea rows={2} value={core.overrides?.[key] ?? viewValue ?? ""} onChange={(e) => setOverride(key, e.target.value)} />
      </label>
    );
  }
  function infoCell(label: string, value: string) {
    return <div className="core-cell" key={label}><span>{label}</span><strong className="core-value">{value}</strong></div>;
  }

  function gain(t: CoreStatTracker, sign: 1 | -1) {
    const raw = Number(amounts[t.id]);
    const amount = Number.isFinite(raw) ? Math.abs(raw) : 0;
    setTracker(t.id, { current: Math.max(0, Math.round((t.current + sign * amount) * 100) / 100) });
    setAmounts({ ...amounts, [t.id]: "" });
  }

  const plain = (n: number) => String(n);

  return (
    <>
      <section className="sheet-section"><h3>Attributes and resources</h3>
        <p className="rules-note">Base values are calculated by the rules engine from your creation choices (Edit Character sets the base). Use +/− to adjust by half a rank (two halves make a full rank, maximum Rank 7) as play, progression, items, or GM rulings change it — adjustments are saved on this sheet, and combat attributes below update from these effective stats.</p>
        <div className="core-grid">
          {adjCell("strength", "Strength", d?.strength, attributeRank, 0.5, 7)}
          {adjCell("agility", "Agility", d?.agility, attributeRank, 0.5, 7)}
          {adjCell("willpower", "Willpower", d?.willpower, attributeRank, 0.5, 7)}
          {adjCell("realmBonus", "Realm Bonus", d?.realmBonus, plain)}
          {MANUAL_NUMBERS.map(stepper)}
        </div>
      </section>

      <section className="sheet-section"><h3>Cultivation and proficiency</h3>
        <div className="core-grid">
          {textCell("realm", "Realm", view?.realm)}
          {textCell("realmStage", "Stage", view?.realmStage)}
          {adjCell("insight", "Insight", view?.insight ?? 0, plain)}
          {adjCell("xp", "XP", view?.xp ?? 0, plain)}
          {adjCell("stageXPProgress", "Stage XP progress", view?.stageXPProgress ?? 0, plain)}
          {textCell("spiritDCR", "Spirit DCR", view?.spiritDCR)}
          {textCell("bodyDCR", "Body DCR", view?.bodyDCR)}
          {textCell("vitalityEnergy", "Vital Energy", view?.vitalityEnergy)}
          {infoCell("Rules version", view?.rulesVersion ?? "Unknown")}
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
        <div className="core-grid">
          {poolCell("stamina", "Stamina", view?.currentStamina, combat.stamina, "effective Strength")}
          {infoCell("Physical Damage", String(combat.physicalDamage))}
          {infoCell("Defense", String(combat.defense))}
          {infoCell("Attack Speed", String(combat.attackSpeed))}
          {infoCell("Movement Speed", String(combat.movementSpeed))}
          {poolCell("spiritEnergy", "Spirit Energy (pool)", view?.currentSE, combat.spiritEnergy, "effective Willpower × (5 + Realm Bonus)")}
          {infoCell("Spirit Energy Control", String(combat.spiritEnergyControl))}
          {infoCell("Soul Defense", String(combat.soulDefense))}
          {infoCell("Soul Strength", String(combat.soulStrength))}
          {poolCell("soul", "Soul Track", view?.currentSoul, combat.soulTrack, "effective Willpower")}
          {textCell("vitalCharges", "Vital charges", view?.vitalCharges)}
        </div>
      </section>

      <section className="sheet-section"><h3>Talents</h3>
        <div className="core-grid">
          {TALENTS.map(([label, key]) => adjCell(key, label, d?.talents?.[key], talentRank, 0.5, 5.5))}
          {adjCell("weaponSpecialty", "Weapon Specialty", d?.weaponSpecialtySteps, talentRank, 0.5, 5.5)}
        </div>
      </section>

      <section className="sheet-section"><h3>Background and traits</h3>
        <datalist id="core-ancestries">{(view?.ancestryOptions ?? []).map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="core-backgrounds">{(view?.backgroundOptions ?? []).map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="core-physiques">{(view?.physiqueOptions ?? []).map((n) => <option key={n} value={n} />)}</datalist>
        <datalist id="core-paths"><option value="Spirit" /><option value="Body" /></datalist>
        <div className="core-grid">
          {textCell("ancestry", "Ancestry", view?.ancestry, "core-ancestries")}
          {textCell("background", "Background", view?.background, "core-backgrounds")}
          {textCell("physique", "Physique", view?.physique, "core-physiques")}
          {textCell("age", "Age", view?.age)}
          {textCell("status", "Status", view?.status)}
          {textCell("path", "Cultivation path", view?.path, "core-paths")}
          {textCell("cultivationChoice", "Cultivation technique or manual", view?.cultivationChoice)}
          {textCell("startingTechnique", "Starting technique", view?.startingTechnique)}
          {textCell("weapon", "Weapon or tool", view?.weapon)}
        </div>
        {textAreaCell("description", "Description", view?.description)}
        {textAreaCell("appearance", "Appearance", view?.appearance)}
        {MANUAL_TEXT.map((name) => <label className="core-cell" key={name}>{name}<textarea rows={2} value={core.text[name] ?? ""} onChange={(e) => setText(name, e.target.value)} /></label>)}
      </section>
    </>
  );
}
