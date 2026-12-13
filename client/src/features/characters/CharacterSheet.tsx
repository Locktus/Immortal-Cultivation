import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { CharacterStatsView, DerivedStatsView } from "./sheet/CoreStats";
import { HistoryTab } from "./sheet/HistoryTab";
import { InventoryTab } from "./sheet/InventoryTab";
import { StatsTab } from "./sheet/StatsTab";
import { TechniquesTab } from "./sheet/TechniquesTab";
import { emptySheet, readSheet } from "./sheet/sheetModel";
import type { CharacterSheetData } from "./sheet/sheetModel";

interface RuleOption { id: string; name: string; }
interface CharacterCatalog { ancestries: RuleOption[]; backgrounds: RuleOption[]; physiques: RuleOption[]; }
interface Character { id: string; name: string; characterData: Record<string, unknown>; rulesVersion?: string | null; }
interface CharacterPreview { remainingCP: number; derived?: Record<string, number> & { talents?: Record<string, number> }; }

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
function numOr(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function CharacterSheet() {
  const { characterId } = useParams();
  const [character, setCharacter] = useState<Character>();
  const [catalog, setCatalog] = useState<CharacterCatalog>();
  const [preview, setPreview] = useState<CharacterPreview>();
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

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      try { await loadCharacter(); }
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

  // Single stats view for the Stats tab: rules-engine derived values (from the
  // creation-calculation preview) merged with stored progression/combat/identity
  // data. CoreStats renders this read-only; manual tracking stays in sheet.metadata.
  const creation = asRecord(character?.characterData.creation);
  const identity = asRecord(creation?.identity) ?? asRecord(character?.characterData.identity);
  const draft = asRecord(creation?.draft);
  const derived = preview?.derived;
  const progression = asRecord(character?.characterData.progression);
  const combatState = asRecord(character?.characterData.combatState);
  const realm = asRecord(character?.characterData.realm);
  const d = derived as Record<string, unknown> | undefined;
  const derivedView: DerivedStatsView | undefined = derived ? {
    strength: derived.strength, agility: derived.agility, willpower: derived.willpower,
    stamina: derived.stamina, physicalDamage: derived.physicalDamage, defense: derived.defense,
    attackSpeed: derived.attackSpeed, movementSpeed: derived.movementSpeed,
    spiritEnergy: derived.spiritEnergy, spiritEnergyControl: derived.spiritEnergyControl,
    soulDefense: derived.soulDefense, soulStrength: derived.soulStrength, soulTrack: derived.soulTrack,
    talents: derived.talents,
    weaponSpecialtySteps: numOr(asRecord(d?.weaponProficiency)?.weaponSpecialtySteps),
    remainingCP: preview?.remainingCP,
    realmBonus: numOr(d?.realmBonus) ?? numOr(realm?.realmBonus)
  } : undefined;
  const statsView: CharacterStatsView = {
    derived: derivedView,
    ancestry: optionNames(draft?.ancestryIds, catalog?.ancestries ?? []),
    background: optionNames(draft?.backgroundIds, catalog?.backgrounds ?? []),
    physique: optionNames(draft?.physiqueIds, catalog?.physiques ?? []),
    ancestryOptions: (catalog?.ancestries ?? []).map((o) => o.name),
    backgroundOptions: (catalog?.backgrounds ?? []).map((o) => o.name),
    physiqueOptions: (catalog?.physiques ?? []).map((o) => o.name),
    age: String(identity?.age || "Not provided"),
    status: creation?.status === "COMPLETE" ? "Complete" : "Draft",
    description: String(identity?.description || "Not provided"),
    appearance: String(identity?.appearance || "Not provided"),
    path: draft?.path === "body" ? "Body" : "Spirit",
    cultivationChoice: String(draft?.cultivationChoice || "Not selected"),
    startingTechnique: String(draft?.spellChoice || draft?.martialChoice || "Not selected"),
    weapon: String(draft?.startingWeapon || "Not selected"),
    insight: numOr(progression?.insight) ?? 0,
    xp: numOr(progression?.xp) ?? 0,
    stage: String(progression?.stage || "Not set"),
    stageXPProgress: numOr(progression?.stageXPProgress) ?? 0,
    spiritDCR: String(progression?.spiritDCR ?? "Unavailable"),
    bodyDCR: String(progression?.bodyDCR ?? "Unavailable"),
    vitalityEnergy: String(progression?.vitalityEnergy ?? "Unavailable"),
    realm: String(asRecord(realm?.spirit)?.realm ?? realm?.realm ?? realm?.stage ?? "Not set"),
    realmStage: String(asRecord(realm?.spirit)?.stage ?? "Not set"),
    rulesVersion: String(character?.rulesVersion ?? "Unknown"),
    currentStamina: numOr(combatState?.currentStamina) ?? numOr(combatState?.stamina),
    currentSE: numOr(combatState?.currentSE) ?? numOr(combatState?.se),
    currentSoul: numOr(combatState?.currentSoul),
    vitalCharges: String(combatState?.vital ?? combatState?.vitalEnergy ?? progression?.vitalityEnergy ?? "—")
  };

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
            {activeTab === "stats" && <StatsTab sheet={sheet} view={statsView} onChange={(next) => updateSheet(() => next)} />}

            {activeTab === "techniques" && <TechniquesTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />}
            {activeTab === "inventory" && <InventoryTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />}
            {activeTab === "history" && <HistoryTab sheet={sheet} onChange={(next) => updateSheet(() => next)} />}
          </div>
        </section>
      )}
    </main>
  );
}
