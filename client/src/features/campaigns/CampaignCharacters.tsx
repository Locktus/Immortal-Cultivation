import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

interface CampaignCharacter {
  id: string;
  name: string;
  ownerId: string;
  characterData: Record<string, unknown>;
}

export function CampaignCharacters() {
  const { campaignId } = useParams();
  const [characters, setCharacters] = useState<CampaignCharacter[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/campaigns/${campaignId}/characters`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load campaign characters.");
        setCharacters(data.characters);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load campaign characters."));
  }, [campaignId]);

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign</p><h1>Campaign Characters</h1></div>
      {error && <p className="form-error" role="alert">{error}</p>}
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
