import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export function CharacterProgression() {
  const { characterId } = useParams();
  const [insight, setInsight] = useState("0");
  const [xp, setXp] = useState("0");
  const [stage, setStage] = useState("");
  const [stageXPProgress, setStageXPProgress] = useState("0");
  const [spiritDCR, setSpiritDCR] = useState("");
  const [bodyDCR, setBodyDCR] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!characterId) return;
    fetch(`/api/characters/${characterId}`)
      .then((response) => response.json())
      .then((data) => {
        const progression = data.character?.characterData?.progression;
        if (!progression) return;
        setInsight(String(progression.insight ?? 0));
        setXp(String(progression.xp ?? 0));
        setStage(String(progression.stage ?? ""));
        setStageXPProgress(String(progression.stageXPProgress ?? 0));
        setSpiritDCR(String(progression.spiritDCR ?? ""));
        setBodyDCR(String(progression.bodyDCR ?? ""));
      })
      .catch(() => setError("Unable to load character progression."));
  }, [characterId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("");
    const payload = {
      insight: Number(insight),
      xp: Number(xp),
      stage,
      stageXPProgress: Number(stageXPProgress),
      ...(spiritDCR ? { spiritDCR: Number(spiritDCR) } : {}),
      ...(bodyDCR ? { bodyDCR: Number(bodyDCR) } : {}),
      historyDescription: "Character progression updated"
    };
    const response = await fetch(`/api/characters/${characterId}/progression`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error?.message ?? "Unable to update progression.");
      return;
    }
    setStatus("Progression saved and change recorded.");
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Character</p><h1>Progression</h1></div>
      <section className="content-card">
        <form className="form-stack" onSubmit={submit}>
          <div className="allocation-grid">
            <label>Insight<input type="number" min="0" value={insight} onChange={(event) => setInsight(event.target.value)} /></label>
            <label>XP<input type="number" min="0" value={xp} onChange={(event) => setXp(event.target.value)} /></label>
            <label>Stage<input value={stage} onChange={(event) => setStage(event.target.value)} placeholder="Example: Qi Gathering Middle" /></label>
            <label>Stage XP progress<input type="number" min="0" value={stageXPProgress} onChange={(event) => setStageXPProgress(event.target.value)} /></label>
            <label>Spirit DCR<input type="number" min="0" step="0.01" value={spiritDCR} onChange={(event) => setSpiritDCR(event.target.value)} /></label>
            <label>Body DCR<input type="number" min="0" step="0.01" value={bodyDCR} onChange={(event) => setBodyDCR(event.target.value)} /></label>
          </div>
          {status && <p className="form-success" role="status">{status}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit">Save Progression</button>
        </form>
      </section>
    </main>
  );
}
