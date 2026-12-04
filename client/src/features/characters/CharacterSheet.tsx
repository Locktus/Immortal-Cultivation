import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HistoryTab, type AutoHistoryEvent } from "./sheet/HistoryTab";
import { InventoryTab } from "./sheet/InventoryTab";
import { StatsTab } from "./sheet/StatsTab";
import { TechniquesTab } from "./sheet/TechniquesTab";
import { emptySheet, readSheet } from "./sheet/sheetModel";
import type { CharacterSheetData } from "./sheet/sheetModel";

interface RuleOption { id: string; name: string; }
interface CharacterCatalog { ancestries: RuleOption[]; backgrounds: RuleOption[]; physiques: RuleOption[]; }
interface Character { id: string; name: string; characterData: Record<string, unknown>; rulesVersion?: string | null; }
interface CharacterPreview { remainingCP: number; derived?: Record<string, number> & { talents?: Record<string, number> }; }

const TALENT_LABELS: Record<string, string> = {
  artifactForging: "Artifact Forging", alchemy: "Alchemy", talisman: "Talisman", martialArt: "Martial Art",
  spells: "Spells", movement: "Movement", cultivation: "Cultivation", comprehension: "Comprehension"
};
const TALENT_RANKS = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"];
const SAVE_DEBOUNCE_MS = 400;

type Tab = "stats" | "techniques" | "inventory" | "history";
const TABS: Array<{ id: Tab; label: string }> = [
  { id: "stats", label: "Stats" },
  { id: "techniques", label: "Techniques" },
  { id: "inventory", label: "Inventory" },
  { id: "history", label: "History" }
];

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}
function optionNames(value: unknown, options: RuleOption[]) {
  if (!Array.isArray(value)) return "None selected";
  const names = value.map((id) => options.find((o) => o.id === id)?.name ?? String(id));
  return names.length ? names.join(", ") : "None selected";
}
function talentRank(value: number) { const rank = Math.min(Math.floor(value), TALENT_RANKS.length - 1); return `${TALENT_RANKS[rank]}${value % 1 ? " (+½)" : ""}`; }
function attributeRank(value: number) { return `${Math.floor(value)}${value % 1 ? "½" : ""}`; }

export function CharacterSheet() {
  const { characterId } = useParams();
  const [character, setCharacter] = useState<Character>();
  const [catalog, setCatalog] = useState<CharacterCatalog>();
  const [preview, setPreview] = useState<CharacterPreview>();
  const [autoEvents, setAutoEvents] = useState<AutoHistoryEvent[]>([]);
  const [sheet, setSheet] = useState<CharacterSheetData>(emptySheet());
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("stats");
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  // header drafts (local edit, save on blur)
  const [portraitDraft, setPortraitDraft] = useState("");
  const [subtitleDraft, setSubtitleDraft] = useState("");

  const characterRef = useRef<Character | undefined>(undefined);
  characterRef.current = character;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  async function loadCharacter() {
    if (!characterId) return;
    const [characterResponse, catalogResponse] = await Promise.all([
      fetch(`/api/characters/${characterId}`),
      fetch("/api/rules/character-creation")
    ]);
    const characterData = await characterResponse.json();
    const catalogData = await catalogResponse.json();
    if (!characterResponse.ok) throw new Error(characterData.error?.message ?? "Unable to load character.");
    if (!catalogResponse.ok) throw new Error("Unable to load character rules.");
    const loadedCharacter = characterData.character as Character;
    setCharacter(loadedCharacter);
    setCatalog(catalogData as CharacterCatalog);
    setNameDraft(loadedCharacter.name);
    const loadedSheet = readSheet(loadedCharacter.characterData);
    setSheet(loadedSheet);
    const identity = asRecord(loadedCharacter.characterData.identity) ?? {};
    setPortraitDraft(typeof identity.portrait === "string" ? identity.portrait : loadedSheet.portrait ?? "");
    setSubtitleDraft(typeof identity.subtitle === "string" ? identity.subtitle : loadedSheet.subtitle ?? "");
    const creation = asRecord(loadedCharacter.characterData.creation);
    const draft = asRecord(creation?.draft);
    if (draft) {
      try {
        const previewResponse = await fetch("/api/rules/character-creation/calculate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
        if (previewResponse.ok) setPreview(await previewResponse.json());
      } catch { /* preview optional */ }
    }
  }

  async function reloadHistory() {
    if (!characterId) return;
    try {
      const res = await fetch(`/api/characters/${characterId}/history`);
      if (res.ok) { const data = await res.json(); setAutoEvents((data.history ?? []) as AutoHistoryEvent[]); }
    } catch { /* history optional */ }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try { await loadCharacter(); if (active) await reloadHistory(); }
      catch (caught) { if (active) setError(caught instanceof Error ? caught.message : "Unable to load character."); }
      finally { if (active) setLoading(false); }
    }
    if (characterId) void load();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId]);

  // flush any pending debounced save on unmount
  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);

  // ---- persistence ----
  async function patchCharacter(patch: Record<string, unknown>): Promise<Character | null> {
    const current = characterRef.current;
    if (!current || !characterId) return null;
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/characters/${characterId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const data = await response.json();
      if (!response.ok) { setError(data.error?.message ?? "Unable to save changes."); return null; }
      const updated = data.character as Character;
      setCharacter(updated);
      await reloadHistory();
      return updated;
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to save changes."); return null; }
    finally { setSaving(false); }
  }

  // persist current sheet (debounced) while keeping local edits responsive
  function scheduleSheetSave(nextSheet: CharacterSheetData) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void flushSheetSave(nextSheet); }, SAVE_DEBOUNCE_MS);
  }
  async function flushSheetSave(nextSheet: CharacterSheetData) {
    const current = characterRef.current;
    if (!current) return;
    const nextData = { ...current.characterData, sheet: nextSheet };
    await patchCharacter({ characterData: nextData });
  }

  function updateSheet(updater: (current: CharacterSheetData) => CharacterSheetData) {
    setSheet((current) => { const next = updater(current); scheduleSheetSave(next); return next; });
  }

  async function saveName() {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === character?.name) { setRenaming(false); setNameDraft(character?.name ?? ""); return; }
    const updated = await patchCharacter({ name: trimmed });
    if (updated) setRenaming(false);
  }

  async function saveIdentity(patch: Record<string, unknown>) {
    const current = characterRef.current;
    if (!current) return;
    const identity = { ...(asRecord(current.characterData.identity) ?? {}), ...patch };
    const nextData = { ...current.characterData, identity };
    await patchCharacter({ characterData: nextData });
  }

  // derived rules view (read-only; from shared rules engine server-side)
  const creation = asRecord(character?.characterData.creation);
  const identity = asRecord(creation?.identity) ?? asRecord(character?.characterData.identity);
  const draft = asRecord(creation?.draft);
  const derived = preview?.derived;
  const progression = asRecord(character?.characterData.progression);
  const combatState = asRecord(character?.characterData.combatState);
  const realm = asRecord(character?.characterData.realm);
  const d = derived as Record<string, unknown> | undefined;

  return (
    <main className="page character-sheet-page">
      <div className="page-heading library-heading sheet-header">
        <div className="sheet-title-block">
          {portraitDraft ? <img className="sheet-portrait" src={portraitDraft} alt="" /> : <div className="sheet-portrait sheet-portrait-empty" aria-hidden="true" />}
          <div>
            <p className="eyebrow">Personal Character Sheet</p>
            {renaming ? (
              <span className="sheet-rename">
                <input aria-label="Character name" value={nameDraft} maxLength={80} onChange={(e) => setNameDraft(e.target.value)} />
                <button type="button" className="primary-button" onClick={() => void saveName()} disabled={saving}>Save</button>
                <button type="button" className="secondary-button" onClick={() => { setRenaming(false); setNameDraft(character?.name ?? ""); }}>Cancel</button>
              </span>
            ) : (
              <span className="sheet-name-row">
                <h1>{character?.name ?? "Character Sheet"}</h1>
                {character && <button type="button" title="Rename character" className="sheet-edit-name" onClick={() => { setNameDraft(character.name); setRenaming(true); }}>✎</button>}
              </span>
            )}
            {/* optional portrait + subtitle; saved on blur */}
            <div className="sheet-header-extras">
              <input aria-label="Portrait URL" placeholder="Portrait URL (optional)" value={portraitDraft} onChange={(e) => setPortraitDraft(e.target.value)} onBlur={() => void saveIdentity({ portrait: portraitDraft.trim() || undefined })} />
              <input aria-label="Subtitle" placeholder="Short subtitle / summary (optional)" value={subtitleDraft} onChange={(e) => setSubtitleDraft(e.target.value)} onBlur={() => void saveIdentity({ subtitle: subtitleDraft.trim() || undefined })} />
            </div>
            {subtitleDraft && <p className="sheet-subtitle">{subtitleDraft}</p>}
          </div>
        </div>
        {character && <Link className="primary-button library-create" to={`/characters/${character.id}/edit`}>Edit Character</Link>}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {saving && <p className="rules-note" role="status">Saving…</p>}

      {loading ? <p role="status">Loading character sheet...</p> : character && (
        <section className="content-card character-sheet">
          {/* Exactly four primary tabs */}
          <nav className="sheet-tabs" role="tablist" aria-label="Character sheet sections">
            {TABS.map((tab) => (
              <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? "sheet-tab sheet-tab-active" : "sheet-tab"} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>
            ))}
          </nav>

          <div className="sheet-content" role="tabpanel">
            {activeTab === "stats" && (
              <>
                <StatsTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />

                <details className="sheet-section sheet-rules-details">
                  <summary>Rules-derived values (calculated)</summary>
                  <p className="rules-note">Calculated automatically from your character data + shared rules; not manually editable here. Raw inputs are in the data-driven fields above.</p>
                  <h3>Identity</h3>
                  <dl className="sheet-grid">
                    <div><dt>Age</dt><dd>{String(identity?.age || "Not provided")}</dd></div>
                    <div><dt>Status</dt><dd>{creation?.status === "COMPLETE" ? "Complete" : "Draft"}</dd></div>
                    <div><dt>Description</dt><dd>{String(identity?.description || "Not provided")}</dd></div>
                    <div><dt>Appearance</dt><dd>{String(identity?.appearance || "Not provided")}</dd></div>
                  </dl>
                  <h3>Creation Choices</h3>
                  <dl className="sheet-grid">
                    <div><dt>Ancestry</dt><dd>{optionNames(draft?.ancestryIds, catalog?.ancestries ?? [])}</dd></div>
                    <div><dt>Background</dt><dd>{optionNames(draft?.backgroundIds, catalog?.backgrounds ?? [])}</dd></div>
                    <div><dt>Physique</dt><dd>{optionNames(draft?.physiqueIds, catalog?.physiques ?? [])}</dd></div>
                    <div><dt>Cultivation path</dt><dd>{draft?.path === "body" ? "Body" : "Spirit"}</dd></div>
                    <div><dt>Cultivation technique or manual</dt><dd>{String(draft?.cultivationChoice || "Not selected")}</dd></div>
                    <div><dt>Starting technique</dt><dd>{String(draft?.spellChoice || draft?.martialChoice || "Not selected")}</dd></div>
                    <div><dt>Weapon or tool</dt><dd>{String(draft?.startingWeapon || "Not selected")}</dd></div>
                    <div><dt>Character Points</dt><dd>{preview ? `${preview.remainingCP} remaining` : "Unavailable"}</dd></div>
                  </dl>
                  <h3>Attributes (calculated)</h3>
                  <dl className="sheet-grid">
                    {(["strength", "agility", "willpower"] as const).map((a) => <div key={a}><dt>{a[0].toUpperCase() + a.slice(1)}</dt><dd>{derived?.[a] === undefined ? "Unavailable" : `Rank ${attributeRank(derived[a] as number)}`}</dd></div>)}
                    {[["Stamina", "stamina"], ["Physical Damage", "physicalDamage"], ["Defense", "defense"], ["Attack Speed", "attackSpeed"], ["Movement Speed", "movementSpeed"], ["Spirit Energy", "spiritEnergy"], ["Spirit Energy Control", "spiritEnergyControl"], ["Soul Defense", "soulDefense"], ["Soul Strength", "soulStrength"], ["Soul Track", "soulTrack"]].map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{(derived?.[key] as number | undefined) ?? "Unavailable"}</dd></div>)}
                  </dl>
                  <h3>Talents (calculated)</h3>
                  <dl className="sheet-grid">
                    {Object.entries(TALENT_LABELS).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{talentRank(derived?.talents?.[key] ?? 0)}</dd></div>)}
                  </dl>
                  <h3>Progression</h3>
                  <dl className="sheet-grid">
                    <div><dt>Insight</dt><dd>{String(progression?.insight ?? 0)}</dd></div>
                    <div><dt>XP</dt><dd>{String(progression?.xp ?? 0)}</dd></div>
                    <div><dt>Stage</dt><dd>{String(progression?.stage || "Not set")}</dd></div>
                    <div><dt>Stage XP progress</dt><dd>{String(progression?.stageXPProgress ?? 0)}</dd></div>
                    <div><dt>Spirit DCR</dt><dd>{String(progression?.spiritDCR ?? "Unavailable")}</dd></div>
                    <div><dt>Body DCR</dt><dd>{String(progression?.bodyDCR ?? "Unavailable")}</dd></div>
                    <div><dt>Vital Energy</dt><dd>{String(progression?.vitalityEnergy ?? "Unavailable")}</dd></div>
                  </dl>
                  <h3>Realm</h3>
                  <dl className="sheet-grid">
                    <div><dt>Realm Bonus</dt><dd>{String(d?.realmBonus ?? realm?.realmBonus ?? "Unavailable")}</dd></div>
                    <div><dt>Path</dt><dd>{draft?.path === "body" ? "Body" : "Spirit"}</dd></div>
                    <div><dt>Realm</dt><dd>{String(asRecord(realm?.spirit)?.realm ?? realm?.realm ?? realm?.stage ?? "Not set")}</dd></div>
                    <div><dt>Stage</dt><dd>{String(asRecord(realm?.spirit)?.stage ?? "Not set")}</dd></div>
                    <div><dt>Rules version</dt><dd>{String(character.rulesVersion ?? "Unknown")}</dd></div>
                  </dl>
                  <h3>Combat state</h3>
                  <dl className="sheet-grid">
                    <div><dt>Stamina</dt><dd>{String(combatState?.currentStamina ?? combatState?.stamina ?? "—")} / {String(combatState?.maxStamina ?? derived?.stamina ?? "—")}</dd></div>
                    <div><dt>Spirit Energy</dt><dd>{String(combatState?.currentSE ?? combatState?.se ?? "—")} / {String(combatState?.maxSE ?? derived?.spiritEnergy ?? "—")}</dd></div>
                    <div><dt>Soul</dt><dd>{String(combatState?.currentSoul ?? "—")} / {String(combatState?.maxSoul ?? derived?.soulTrack ?? "—")}</dd></div>
                    <div><dt>Vital charges</dt><dd>{String(combatState?.vital ?? combatState?.vitalEnergy ?? progression?.vitalityEnergy ?? "—")}</dd></div>
                  </dl>
                </details>
              </>
            )}

            {activeTab === "techniques" && <TechniquesTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />}
            {activeTab === "inventory" && <InventoryTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />}
            {activeTab === "history" && <HistoryTab sheet={sheet} onChange={(next) => updateSheet(() => next)} autoEvents={autoEvents} />}
          </div>
        </section>
      )}
    </main>
  );
}
