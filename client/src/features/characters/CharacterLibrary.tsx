import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

interface Character {
  id: string;
  name: string;
  characterData: Record<string, unknown>;
  rulesVersion: string | null;
  updatedAt: string;
}

const CREATION_STEPS = [
  "Identity",
  "Background",
  "Physique",
  "Attributes",
  "Talents",
  "Cultivation",
  "Techniques & Manuals",
  "Equipment",
  "Review"
];

interface RuleOption {
  id: string;
  name: string;
  cost: number;
  description: string;
  effects?: Record<string, number>;
  talentEffects?: Record<string, number>;
  special?: string[];
}

interface CharacterCatalog {
  rulesVersion: string;
  startingCP: number;
  freeStatPoints: number;
  freeTalentPoints: number;
  ancestries: RuleOption[];
  backgrounds: RuleOption[];
  physiques: RuleOption[];
  rank1Spells: string[];
  startingMartialArts: string[];
}

type TalentKey = "artifactForging" | "alchemy" | "talisman" | "martialArt" | "spells" | "movement" | "cultivation" | "comprehension";

interface CharacterPreview {
  valid: boolean;
  errors: string[];
  remainingCP: number;
  derived?: Record<string, unknown> & { talents?: Partial<Record<TalentKey, number>> };
}

const TALENT_LABELS: Record<TalentKey, string> = {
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

function randomCharacterName() {
  const familyNames = ["Bai", "Chen", "Gu", "Han", "Lin", "Luo", "Shen", "Su", "Wei", "Xia", "Yan", "Yun"];
  const givenNames = ["An", "Bao", "Feng", "Hua", "Jian", "Mei", "Rui", "Tian", "Xue", "Yue", "Zhen", "Zhi"];
  return `${familyNames[Math.floor(Math.random() * familyNames.length)]} ${givenNames[Math.floor(Math.random() * givenNames.length)]}`;
}

function formatTalentRank(value: number) {
  const rank = Math.min(Math.floor(value), TALENT_RANKS.length - 1);
  return `${TALENT_RANKS[rank]}${value % 1 ? " (+½)" : ""}`;
}

function formatAttributeRank(value: number) {
  return `${Math.floor(value)}${value % 1 ? "½" : ""}`;
}

function CharacterForm({ character }: { character?: Character }) {
  const navigate = useNavigate();
  const savedCreation = character?.characterData.creation as Record<string, unknown> | undefined;
  const savedIdentity = savedCreation?.identity as Record<string, unknown> | undefined;
  const savedDraft = savedCreation?.draft as Record<string, unknown> | undefined;
  const [catalog, setCatalog] = useState<CharacterCatalog>();
  const [name, setName] = useState(character?.name ?? (typeof savedIdentity?.name === "string" ? savedIdentity.name : ""));
  const [age, setAge] = useState(typeof savedIdentity?.age === "string" ? savedIdentity.age : "");
  const [description, setDescription] = useState(typeof savedIdentity?.description === "string" ? savedIdentity.description : "");
  const [appearance, setAppearance] = useState(typeof savedIdentity?.appearance === "string" ? savedIdentity.appearance : "");
  const [currentStep, setCurrentStep] = useState(typeof savedCreation?.currentStep === "number" ? savedCreation.currentStep : 0);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    Array.isArray(savedCreation?.completedSteps) ? savedCreation.completedSteps as number[] : []
  );
  const [savedId, setSavedId] = useState(character?.id);
  const [error, setError] = useState("");
  const [budgetWarning, setBudgetWarning] = useState("");
  const [ancestryIds, setAncestryIds] = useState<string[]>(Array.isArray(savedDraft?.ancestryIds) ? savedDraft.ancestryIds as string[] : ["human"]);
  const [backgroundIds, setBackgroundIds] = useState<string[]>(Array.isArray(savedDraft?.backgroundIds) ? savedDraft.backgroundIds as string[] : ["civilian"]);
  const [physiqueIds, setPhysiqueIds] = useState<string[]>(Array.isArray(savedDraft?.physiqueIds) ? savedDraft.physiqueIds as string[] : []);
  const [statPoints, setStatPoints] = useState<Record<"strength" | "agility" | "willpower", number>>(
    savedDraft?.statPoints as Record<"strength" | "agility" | "willpower", number> ?? { strength: 0, agility: 0, willpower: 0 }
  );
  const [talentPoints, setTalentPoints] = useState<Partial<Record<TalentKey, number>>>(
    savedDraft?.talentPoints as Partial<Record<TalentKey, number>> ?? {}
  );
  const [path, setPath] = useState<"spirit" | "body">(savedDraft?.path === "body" ? "body" : "spirit");
  const [cultivationChoice, setCultivationChoice] = useState(typeof savedDraft?.cultivationChoice === "string" ? savedDraft.cultivationChoice : "");
  const [spellChoice, setSpellChoice] = useState(typeof savedDraft?.spellChoice === "string" ? savedDraft.spellChoice : "");
  const [martialChoice, setMartialChoice] = useState(typeof savedDraft?.martialChoice === "string" ? savedDraft.martialChoice : "");
  const [startingWeapon, setStartingWeapon] = useState(typeof savedDraft?.startingWeapon === "string" ? savedDraft.startingWeapon : "");
  const [preview, setPreview] = useState<CharacterPreview>();

  useEffect(() => {
    fetch("/api/rules/character-creation")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Unable to load rules catalog.")))
      .then(setCatalog)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load rules catalog."));
  }, []);

  const draft = {
    ancestryIds,
    backgroundIds,
    physiqueIds,
    statPoints,
    talentPoints,
    weaponSpecialty: startingWeapon,
    weaponTalentSteps: 0,
    path,
    cultivationChoice,
    techniqueChoice: "",
    martialChoice: martialChoice || undefined,
    spellChoice: spellChoice || undefined,
    startingWeapon
  };

  useEffect(() => {
    fetch("/api/rules/character-creation/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft)
    })
      .then((response) => response.json())
      .then(setPreview)
      .catch(() => setPreview(undefined));
  }, [ancestryIds.join(","), backgroundIds.join(","), physiqueIds.join(","), JSON.stringify(statPoints), JSON.stringify(talentPoints), path, cultivationChoice, spellChoice, martialChoice, startingWeapon]);

  function toggleList(value: string, values: string[], setter: (values: string[]) => void) {
    setter(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }

  function toggleCPOption(value: string, values: string[], setter: (values: string[]) => void, options: RuleOption[]) {
    const nextValues = values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
    const costFor = (ids: string[], available: RuleOption[]) => ids.reduce((sum, id) => sum + (available.find((option) => option.id === id)?.cost ?? 0), 0);
    const nextCost = costFor(ancestryIds, catalog?.ancestries ?? []) +
      costFor(backgroundIds, catalog?.backgrounds ?? []) +
      costFor(physiqueIds, catalog?.physiques ?? []) -
      costFor(values, options) + costFor(nextValues, options);
    if (catalog && nextCost > catalog.startingCP) {
      setBudgetWarning(`That choice would exceed the ${catalog.startingCP} CP budget. Remove another selection first.`);
      return;
    }
    setBudgetWarning("");
    setter(nextValues);
  }

  function updateStatPoints(attribute: "strength" | "agility" | "willpower", points: number) {
    const next = { ...statPoints, [attribute]: points };
    if (Object.values(next).reduce((sum, value) => sum + value, 0) > (catalog?.freeStatPoints ?? 3)) {
      setBudgetWarning(`You have used all ${catalog?.freeStatPoints ?? 3} free Attribute Points.`);
      return;
    }
    setBudgetWarning("");
    setStatPoints(next);
  }

  function updateTalentPoints(talent: TalentKey, points: number) {
    const next = { ...talentPoints, [talent]: points };
    if (Object.values(next).reduce((sum, value) => sum + (value ?? 0), 0) > (catalog?.freeTalentPoints ?? 3)) {
      setBudgetWarning(`You have used all ${catalog?.freeTalentPoints ?? 3} free Talent Points.`);
      return;
    }
    setBudgetWarning("");
    setTalentPoints(next);
  }

  const selectedCPCost = (catalog?.ancestries ?? []).filter((option) => ancestryIds.includes(option.id)).reduce((sum, option) => sum + option.cost, 0) +
    (catalog?.backgrounds ?? []).filter((option) => backgroundIds.includes(option.id)).reduce((sum, option) => sum + option.cost, 0) +
    (catalog?.physiques ?? []).filter((option) => physiqueIds.includes(option.id)).reduce((sum, option) => sum + option.cost, 0);
  const startingCP = catalog?.startingCP ?? 5;

  async function saveDraft(nextStep: number, status: "DRAFT" | "COMPLETE" = "DRAFT") {
    setError("");
    setBudgetWarning("");
    const nextCompleted = status === "COMPLETE"
      ? [...new Set([...completedSteps, currentStep])]
      : [...new Set([...completedSteps, currentStep])];
    const payload = {
      name: name.trim() || "Unnamed Character",
      rulesVersion: catalog?.rulesVersion,
      characterData: {
        ...character?.characterData,
        creation: {
          status,
          currentStep: nextStep,
          completedSteps: nextCompleted,
          identity: { name, age, description, appearance },
          draft,
          rulesStatus: "RULE_EXTRACTED"
        }
      }
    };
    try {
      const response = await fetch(savedId ? `/api/characters/${savedId}` : "/api/characters", {
        method: savedId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.fields?.join(" ") ?? data.error?.message ?? "Unable to save character.");
        return false;
      }
      setSavedId(data.character.id);
      setCompletedSteps(nextCompleted);
      setCurrentStep(nextStep);
      if (!character && data.character.id) window.history.replaceState(null, "", `/characters/${data.character.id}`);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save character.");
      return false;
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (preview && preview.valid) {
      if (await saveDraft(8, "COMPLETE")) navigate("/characters");
    } else {
      setError(preview?.errors.join(" ") ?? "Resolve the character validation errors before saving.");
    }
  }

  const statPointTotal = Object.values(statPoints).reduce((sum, value) => sum + value, 0);
  const talentPointTotal = Object.values(talentPoints).reduce((sum, value) => sum + (value ?? 0), 0);
  const previewNumber = (key: string, fallback = 0) => {
    const value = preview?.derived?.[key];
    return typeof value === "number" ? value : fallback;
  };

  return (
    <div>
      <ol className="wizard-steps" aria-label="Character creation steps">
        {CREATION_STEPS.map((step, index) => (
          <li key={step} className={`${index === currentStep ? "wizard-step-active" : ""} ${completedSteps.includes(index) ? "wizard-step-complete" : ""}`}>
            <button type="button" onClick={() => void saveDraft(index)}><span>{index + 1}</span>{step}</button>
          </li>
        ))}
      </ol>
      {error && <p className="form-error" role="alert">{error}</p>}
      {budgetWarning && <p className="form-error" role="alert">{budgetWarning}</p>}
      {currentStep === 0 && (
        <form className="form-stack" onSubmit={submit}>
          <label>Character Name<input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required /></label>
          <button className="secondary-button" type="button" onClick={() => setName(randomCharacterName())}>Generate random name</button>
          <label>Age <span className="optional-field">(optional)</span><input value={age} onChange={(event) => setAge(event.target.value)} maxLength={20} /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} /></label>
          <label>Appearance<textarea value={appearance} onChange={(event) => setAppearance(event.target.value)} rows={3} /></label>
          <div className="button-row"><button className="primary-button" type="button" onClick={() => void saveDraft(1)}>Save and Continue</button><Link className="secondary-button" to="/characters">Cancel</Link></div>
        </form>
      )}
      {currentStep === 1 && catalog && (
        <section>
          <p className="rules-note">This is where you select your background and ancestry. This selection, along with the Physique section right after, uses a shared Character Points (CP) pool. You have 5 total CP to use between the two sections.</p>
          <p className="budget-summary" role="status"><strong>Shared CP pool</strong> {startingCP - selectedCPCost} remaining of {startingCP} ({selectedCPCost} spent)</p>
          <h2>Ancestry</h2>
          <div className="option-grid">
            {catalog.ancestries.map((option) => <label className="option-card" key={option.id}><input type="checkbox" checked={ancestryIds.includes(option.id)} onChange={() => toggleCPOption(option.id, ancestryIds, setAncestryIds, catalog.ancestries)} /><strong>{option.name}</strong><span>{option.cost} CP</span><small>{option.description}</small></label>)}
          </div>
          <h2>Background</h2><p className="rules-note">Choose backgrounds that tell a coherent story. Civilian cannot be combined with another background.</p>
          <div className="option-grid">
            {catalog.backgrounds.map((option) => <label className="option-card" key={option.id}><input type="checkbox" checked={backgroundIds.includes(option.id)} onChange={() => toggleCPOption(option.id, backgroundIds, setBackgroundIds, catalog.backgrounds)} /><strong>{option.name}</strong><span>{option.cost > 0 ? `Cost ${option.cost} CP` : option.cost < 0 ? `Returns ${Math.abs(option.cost)} CP` : "0 CP"}</span><small>{option.description}</small></label>)}
          </div>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(0)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(2)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 2 && catalog && (
        <section>
          <p className="budget-summary" role="status"><strong>Shared CP pool</strong> {startingCP - selectedCPCost} remaining of {startingCP} ({selectedCPCost} spent)</p>
          <h2>Physique</h2><p className="rules-note">A physique costs CP equal to its rank. Several choices may be combined if CP and GM approval allow.</p>
          <div className="option-grid">
            {catalog.physiques.map((option) => <label className="option-card" key={option.id}><input type="checkbox" checked={physiqueIds.includes(option.id)} onChange={() => toggleCPOption(option.id, physiqueIds, setPhysiqueIds, catalog.physiques)} /><strong>{option.name}</strong><span>{option.cost} CP</span><small>{option.description}</small></label>)}
          </div>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(1)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(3)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 3 && (
        <section>
          <h2>Attributes</h2><p className="rules-note">Every Core Attribute begins at Rank 2. Allocate exactly 3 points; no attribute may exceed Rank 5 through free points alone.</p>
          <p className="budget-summary" role="status"><strong>Attribute Points</strong> {Math.max(0, (catalog?.freeStatPoints ?? 3) - statPointTotal)} remaining of {catalog?.freeStatPoints ?? 3}; current ranks include your selections above.</p>
          <div className="allocation-grid">
            {(["strength", "agility", "willpower"] as const).map((attribute) => <label key={attribute}><strong>{attribute[0].toUpperCase() + attribute.slice(1)}: Rank {formatAttributeRank(previewNumber(attribute, 2))}</strong><input type="number" min={0} max={3} value={statPoints[attribute]} onChange={(event) => updateStatPoints(attribute, Number(event.target.value))} /></label>)}
          </div><p>Free points used: {statPointTotal} / 3</p>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(2)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(4)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 4 && (
        <section>
          <h2>Talents</h2><p className="rules-note">Every Talent begins at Inferior. Spend exactly 3 points; no free Talent may exceed Superior.</p>
          <p className="budget-summary" role="status"><strong>Talent Points</strong> {Math.max(0, (catalog?.freeTalentPoints ?? 3) - talentPointTotal)} remaining of {catalog?.freeTalentPoints ?? 3}; current ranks include your selections above.</p>
          <div className="allocation-grid">
            {(Object.keys(TALENT_LABELS) as TalentKey[]).map((talent) => <label key={talent}><strong>{TALENT_LABELS[talent]}</strong><input type="range" min={0} max={2} step={1} value={talentPoints[talent] ?? 0} aria-label={`${TALENT_LABELS[talent]} rank allocation`} onChange={(event) => updateTalentPoints(talent, Number(event.target.value))} /><output>{formatTalentRank(preview?.derived?.talents?.[talent] ?? talentPoints[talent] ?? 0)}</output></label>)}
          </div><p>Free points used: {talentPointTotal} / 3</p>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(3)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(5)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 5 && (
        <section>
          <h2>Cultivation</h2>
          <label className="form-stack"><strong>Path</strong><select value={path} onChange={(event) => setPath(event.target.value as "spirit" | "body")}><option value="spirit">Spirit cultivation</option><option value="body">Body cultivation</option></select></label>
          <label className="form-stack"><strong>Starting {path === "spirit" ? "Mortal cultivation technique" : "Spirit-grade body manual"}</strong><input value={cultivationChoice} onChange={(event) => setCultivationChoice(event.target.value)} placeholder={path === "spirit" ? "Name of the Mortal-grade technique" : "Name of the body manual"} /></label>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(4)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(6)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 6 && catalog && (
        <section>
          <h2>Techniques & Starting Kit</h2>
          <div className="form-stack">
            {path === "spirit" ? <label><strong>Starting martial art or Rank 1 spell</strong><select value={spellChoice || martialChoice} onChange={(event) => { setSpellChoice(catalog.rank1Spells.includes(event.target.value) ? event.target.value : ""); setMartialChoice(catalog.startingMartialArts.includes(event.target.value) ? event.target.value : ""); }}><option value="">Choose one</option><optgroup label="Rank 1 spells">{catalog.rank1Spells.map((spell) => <option key={spell}>{spell}</option>)}</optgroup><optgroup label="Mortal martial arts">{catalog.startingMartialArts.map((art) => <option key={art}>{art}</option>)}</optgroup></select></label> : <label><strong>Starting martial art</strong><select value={martialChoice} onChange={(event) => setMartialChoice(event.target.value)}><option value="">Choose one</option>{catalog.startingMartialArts.map((art) => <option key={art}>{art}</option>)}</select></label>}
            <label><strong>Starting weapon or tool</strong><input value={startingWeapon} onChange={(event) => setStartingWeapon(event.target.value)} placeholder="Example: sword, staff, bow, smith's hammer" /></label>
          </div>
          <p className="rules-note">Every new character begins with 100 crowns, traveling clothes, a pack, and a Rank 1 weapon or tool of their trade.</p>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(5)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(7)}>Save and Continue</button></div>
        </section>
      )}
      {currentStep === 7 && (
        <section>
          <h2>Equipment</h2><p>Starting equipment is fixed by the Core Rulebook: a Rank 1 weapon or tool (+1 to PL when used), traveling clothes, a pack, and 100 crowns. Background effects may add or replace wealth.</p>
          <p><strong>Starting weapon/tool:</strong> {startingWeapon || "Not selected"}</p>
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(6)}>Back</button><button className="primary-button" type="button" onClick={() => void saveDraft(8)}>Review Character</button></div>
        </section>
      )}
      {currentStep === 8 && (
        <form className="form-stack" onSubmit={submit}>
          <h2>Review & Validation</h2>
          {preview && <><p><strong>Remaining CP:</strong> {preview.remainingCP}</p>{preview.derived && <p><strong>Derived:</strong> Stamina {previewNumber("stamina")}; SE {previewNumber("spiritEnergy")}; Soul track {previewNumber("soulTrack")}; Physical Damage {previewNumber("physicalDamage")}; Defense {previewNumber("defense")}; Attack/Movement Speed {previewNumber("attackSpeed")}/{previewNumber("movementSpeed")}</p>}</>}
          {preview?.valid === false && <div className="form-error"><strong>Validation issues:</strong><ul>{preview.errors.map((item) => <li key={item}>{item}</li>)}</ul></div>}
          <div className="button-row"><button className="secondary-button" type="button" onClick={() => void saveDraft(7)}>Back</button><button className="primary-button" type="submit" disabled={!preview?.valid}>Create Character</button></div>
        </form>
      )}
    </div>
  );
}

export function CharacterEditor() {
  const { characterId } = useParams();
  const [character, setCharacter] = useState<Character>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(characterId));

  useEffect(() => {
    if (!characterId) {
      setLoading(false);
      return;
    }
    setCharacter(undefined);
    setLoading(true);
    fetch(`/api/characters/${characterId}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load character.");
        setCharacter(data.character);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load character."))
      .finally(() => setLoading(false));
  }, [characterId]);

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">Personal Library</p>
        <h1>{characterId ? "Edit Character" : "Create Character"}</h1>
      </div>
      <section className="content-card">
        {error ? <p className="form-error" role="alert">{error}</p> : loading ? <p role="status">Loading character...</p> : <CharacterForm character={character} />}
      </section>
    </main>
  );
}

export function CharacterLibrary() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("updated");
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch(`/api/characters?search=${encodeURIComponent(search)}&sort=${sort}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? "Unable to load characters.");
    setCharacters(data.characters);
  }

  useEffect(() => {
    load().catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load characters."));
  }, [search, sort]);

  async function duplicate(id: string) {
    await fetch(`/api/characters/${id}/duplicate`, { method: "POST" });
    await load();
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this character? This cannot be undone.")) return;
    await fetch(`/api/characters/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <main className="page">
      <div className="page-heading library-heading">
        <div>
          <p className="eyebrow">Personal Collection</p>
          <h1>My Characters</h1>
        </div>
        <Link className="primary-button library-create" to="/characters/new">Create Character</Link>
      </div>
      <div className="library-controls">
        <input aria-label="Search characters" placeholder="Search characters" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Sort characters" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="updated">Recently updated</option>
          <option value="name">Name</option>
        </select>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="character-grid">
        {characters.map((character) => (
          <article className="character-card" key={character.id}>
            <Link className="character-name" to={`/characters/${character.id}/sheet`}>{character.name}</Link>
            <p>{typeof character.characterData.description === "string"
              ? character.characterData.description
              : typeof (character.characterData.creation as Record<string, unknown> | undefined)?.identity === "object"
                ? String(((character.characterData.creation as Record<string, unknown>).identity as Record<string, unknown>).description ?? "No description yet.")
                : "No description yet."}</p>
            <div className="character-actions">
              <Link to={`/characters/${character.id}/edit`}>Edit</Link>
              <button type="button" onClick={() => void duplicate(character.id)}>Duplicate</button>
              <button type="button" className="danger-button" onClick={() => void remove(character.id)}>Delete</button>
            </div>
          </article>
        ))}
        {!error && characters.length === 0 && (
          <section className="content-card empty-state">
            <p>No characters in your personal library yet.</p>
          </section>
        )}
      </div>
    </main>
  );
}
