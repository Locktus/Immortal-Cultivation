import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

interface CampaignCharacter {
  id: string;
  name: string;
  ownerId: string;
  characterData: Record<string, unknown>;
}

interface PersonalCharacter {
  id: string;
  name: string;
}

export function CampaignCharacters() {
  const { campaignId } = useParams();
  const [characters, setCharacters] = useState<CampaignCharacter[]>([]);
  const [personalCharacters, setPersonalCharacters] = useState<PersonalCharacter[]>([]);
  const [selectedPersonalId, setSelectedPersonalId] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function loadCampaignCharacters() {
    const response = await fetch(`/api/campaigns/${campaignId}/characters`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? "Unable to load campaign characters.");
    setCharacters(data.characters);
  }

  useEffect(() => {
    loadCampaignCharacters().catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load campaign characters."));
    fetch("/api/characters")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load your personal characters.");
        setPersonalCharacters(data.characters);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load your personal characters."));
  }, [campaignId]);

  async function importPersonalCharacter() {
    if (!campaignId || !selectedPersonalId) return;
    setError("");
    setStatus("");
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/characters/from-personal/${selectedPersonalId}`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? "Unable to add character to campaign.");
      setStatus(`${data.character.name} was added to this campaign.`);
      await loadCampaignCharacters();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to add character to campaign.");
    }
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign</p><h1>Campaign Characters</h1></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {status && <p className="form-success" role="status">{status}</p>}
      <section className="content-card campaign-import">
        <h2>Add from My Characters</h2>
        <div className="button-row">
          <select aria-label="Personal character to add" value={selectedPersonalId} onChange={(event) => setSelectedPersonalId(event.target.value)}>
            <option value="">Choose a character</option>
            {personalCharacters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
          </select>
          <button className="primary-button" type="button" disabled={!selectedPersonalId} onClick={() => void importPersonalCharacter()}>Add to Campaign</button>
        </div>
        {personalCharacters.length === 0 && <p className="rules-note">Create a character in My Characters before adding one here.</p>}
      </section>
      <div className="character-grid">
        {characters.map((character) => (
          <article className="character-card" key={character.id}>
            <strong className="character-name">{character.name}</strong>
            <p>{typeof character.characterData.description === "string" ? character.characterData.description : "No description yet."}</p>
          </article>
        ))}
        {!error && characters.length === 0 && <section className="content-card empty-state"><p>No campaign characters have been created yet.</p></section>}
      </div>
    </main>
  );
}
