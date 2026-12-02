import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

interface RuleOption {
  id: string;
  name: string;
}

interface CharacterCatalog {
  ancestries: RuleOption[];
  backgrounds: RuleOption[];
  physiques: RuleOption[];
}

interface Character {
  id: string;
  name: string;
  characterData: Record<string, unknown>;
}

interface CharacterPreview {
  remainingCP: number;
  derived?: Record<string, number> & { talents?: Record<string, number> };
}

const TALENT_LABELS: Record<string, string> = {
  artifactForging: "Artifact Forging",
  alchemy: "Alchemy",
  talisman: "Talisman",
  martialArt: "Martial Art",
  spells: "Spells",
  movement: "Movement",
  cultivation: "Cultivation",
  comprehension: "Comprehension"
};

const TALENT_RANKS = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"];

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

function optionNames(value: unknown, options: RuleOption[]) {
  if (!Array.isArray(value)) return "None selected";
  const names = value.map((id) => options.find((option) => option.id === id)?.name ?? String(id));
  return names.length ? names.join(", ") : "None selected";
}

function talentRank(value: number) {
  const rank = Math.min(Math.floor(value), TALENT_RANKS.length - 1);
  return `${TALENT_RANKS[rank]}${value % 1 ? " (+½)" : ""}`;
}

function attributeRank(value: number) {
  return `${Math.floor(value)}${value % 1 ? "½" : ""}`;
}

export function CharacterSheet() {
  const { characterId } = useParams();
  const [character, setCharacter] = useState<Character>();
  const [catalog, setCatalog] = useState<CharacterCatalog>();
  const [preview, setPreview] = useState<CharacterPreview>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [characterResponse, catalogResponse] = await Promise.all([
          fetch(`/api/characters/${characterId}`),
          fetch("/api/rules/character-creation")
        ]);
        const characterData = await characterResponse.json();
        const catalogData = await catalogResponse.json();
        if (!characterResponse.ok) throw new Error(characterData.error?.message ?? "Unable to load character.");
        if (!catalogResponse.ok) throw new Error("Unable to load character rules.");

        const loadedCharacter = characterData.character as Character;
        const loadedCatalog = catalogData as CharacterCatalog;
        const creation = asRecord(loadedCharacter.characterData.creation);
        const draft = asRecord(creation?.draft);
        let loadedPreview: CharacterPreview | undefined;
        if (draft) {
          const previewResponse = await fetch("/api/rules/character-creation/calculate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(draft)
          });
          if (previewResponse.ok) loadedPreview = await previewResponse.json();
        }
        if (active) {
          setCharacter(loadedCharacter);
          setCatalog(loadedCatalog);
          setPreview(loadedPreview);
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Unable to load character.");
      } finally {
        if (active) setLoading(false);
      }
    }

    if (characterId) void load();
    return () => { active = false; };
  }, [characterId]);

  const creation = asRecord(character?.characterData.creation);
  const identity = asRecord(creation?.identity);
  const draft = asRecord(creation?.draft);
  const derived = preview?.derived;

  return (
    <main className="page">
      <div className="page-heading library-heading">
        <div><p className="eyebrow">Personal Character Sheet</p><h1>{character?.name ?? "Character Sheet"}</h1></div>
        {character && <Link className="primary-button library-create" to={`/characters/${character.id}/edit`}>Edit Character</Link>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p role="status">Loading character sheet...</p> : character && (
        <section className="content-card character-sheet">
          <section className="sheet-section">
            <h2>Identity</h2>
            <dl className="sheet-grid">
              <div><dt>Age</dt><dd>{String(identity?.age || "Not provided")}</dd></div>
              <div><dt>Status</dt><dd>{creation?.status === "COMPLETE" ? "Complete" : "Draft"}</dd></div>
              <div><dt>Description</dt><dd>{String(identity?.description || "Not provided")}</dd></div>
              <div><dt>Appearance</dt><dd>{String(identity?.appearance || "Not provided")}</dd></div>
            </dl>
          </section>
          <section className="sheet-section">
            <h2>Creation Choices</h2>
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
          </section>
          <section className="sheet-section">
            <h2>Attributes</h2>
            <dl className="sheet-grid">
              {(["strength", "agility", "willpower"] as const).map((attribute) => <div key={attribute}><dt>{attribute[0].toUpperCase() + attribute.slice(1)}</dt><dd>{derived?.[attribute] === undefined ? "Unavailable" : `Rank ${attributeRank(derived[attribute])}`}</dd></div>)}
              {[["Stamina", "stamina"], ["Physical Damage", "physicalDamage"], ["Defense", "defense"], ["Attack Speed", "attackSpeed"], ["Movement Speed", "movementSpeed"], ["Spirit Energy", "spiritEnergy"], ["Spirit Energy Control", "spiritEnergyControl"], ["Soul Defense", "soulDefense"], ["Soul Strength", "soulStrength"], ["Soul Track", "soulTrack"]].map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{derived?.[key] ?? "Unavailable"}</dd></div>)}
            </dl>
          </section>
          <section className="sheet-section">
            <h2>Talents</h2>
            <dl className="sheet-grid">
              {Object.entries(TALENT_LABELS).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{talentRank(derived?.talents?.[key] ?? 0)}</dd></div>)}
            </dl>
          </section>
        </section>
      )}
    </main>
  );
}