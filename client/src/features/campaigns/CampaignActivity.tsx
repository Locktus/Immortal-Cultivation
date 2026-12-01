import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { io, Socket } from "socket.io-client";

interface ActivityItem {
  id: string;
  username: string;
  characterId?: string | null;
  type: "CHAT" | "ROLL";
  visibility: "PUBLIC" | "PRIVATE";
  content: { message?: string; stat?: string; total?: number; degree?: string; diceResults?: number[]; description?: string };
  createdAt: string;
}

export function CampaignActivity() {
  const { campaignId } = useParams();
  const [socket, setSocket] = useState<Socket>();
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | "CHAT" | "ROLL">("ALL");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [rollVisibility, setRollVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [rollStat, setRollStat] = useState("strength");
  const [rollRank, setRollRank] = useState("2");
  const [realmBonus, setRealmBonus] = useState("1");
  const [talentBonus, setTalentBonus] = useState("0");
  const [dn, setDn] = useState("12");
  const [rollCondition, setRollCondition] = useState("NORMAL");
  const [rollDescription, setRollDescription] = useState("");
  const [characters, setCharacters] = useState<Array<{ id: string; name: string }>>([]);
  const [characterId, setCharacterId] = useState("");

  async function loadActivity(cursor?: string) {
    setLoadingMore(Boolean(cursor));
    try {
      const params = new URLSearchParams({ limit: "50", filter });
      if (cursor) params.set("cursor", cursor);
      const response = await fetch(`/api/campaigns/${campaignId}/activity?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message ?? "Unable to load activity.");
      const incoming = [...data.activity].reverse() as ActivityItem[];
      setActivity((current) => cursor ? [...incoming, ...current] : incoming);
      setNextCursor(data.nextCursor);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load activity.");
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    setError("");
    setActivity([]);
    setNextCursor(null);
    loadActivity();
    fetch(`/api/campaigns/${campaignId}/characters`)
      .then((response) => response.json())
      .then((data) => setCharacters(Array.isArray(data.characters) ? data.characters : []))
      .catch(() => setCharacters([]));

    const connection = io({ withCredentials: true });
    setSocket(connection);
    connection.on("connect", () => {
      connection.emit("join-campaign", { campaignId });
      void loadActivity();
    });
    connection.on("chat:new", (item: ActivityItem) => {
      setActivity((current) => [...current, { ...item, type: "CHAT", visibility: "PUBLIC" }]);
    });
    connection.on("roll:new", (item: ActivityItem) => {
      setActivity((current) => [...current, { ...item, type: "ROLL" }]);
    });
    connection.on("chat:error", (payload: { message?: string }) => {
      setError(payload.message ?? "Chat is unavailable.");
    });
    connection.on("connect_error", () => setError("Unable to connect to campaign chat."));

    return () => {
      connection.disconnect();
    };
  }, [campaignId, filter]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!socket || !message.trim()) return;
    socket.emit("chat:send", { campaignId, message: message.trim() });
    setMessage("");
  }

  function submitRoll() {
    if (!socket) return;
    socket.emit("roll:submit", {
      campaignId,
      characterId: characterId || undefined,
      stat: rollStat,
      statRank: Number(rollRank),
      statHalfRank: false,
      realmBonus: Number(realmBonus),
      talentBonus: Number(talentBonus),
      otherModifier: 0,
      difficultyNumber: Number(dn),
      condition: rollCondition,
      description: rollDescription,
      visibility: rollVisibility
    });
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign</p><h1>Chat & Rolls</h1></div>
      <section className="roll-panel">
        <h2>Core Roll</h2>
        <div className="roll-controls">
          <select aria-label="Campaign character" value={characterId} onChange={(event) => setCharacterId(event.target.value)}><option value="">No character</option>{characters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}</select>
          <select aria-label="Roll stat" value={rollStat} onChange={(event) => setRollStat(event.target.value)}><option value="strength">Strength</option><option value="agility">Agility</option><option value="willpower">Willpower</option></select>
          <input aria-label="Stat rank" type="number" min="1" max="7" value={rollRank} onChange={(event) => setRollRank(event.target.value)} />
          <input aria-label="Realm bonus" type="number" min="1" max="28" value={realmBonus} onChange={(event) => setRealmBonus(event.target.value)} />
          <input aria-label="Talent bonus" type="number" min="0" max="16" value={talentBonus} onChange={(event) => setTalentBonus(event.target.value)} />
          <input aria-label="Difficulty Number" type="number" min="1" max="100" value={dn} onChange={(event) => setDn(event.target.value)} />
          <select aria-label="Roll condition" value={rollCondition} onChange={(event) => setRollCondition(event.target.value)}><option value="NORMAL">Normal</option><option value="ADVANTAGE">Advantage</option><option value="PRESSURE">Pressure</option></select>
          <select aria-label="Roll visibility" value={rollVisibility} onChange={(event) => setRollVisibility(event.target.value as "PUBLIC" | "PRIVATE")}><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></select>
        </div>
        <input className="roll-description" aria-label="Roll description" value={rollDescription} onChange={(event) => setRollDescription(event.target.value)} placeholder="Describe the roll" maxLength={500} />
        <button className="primary-button" type="button" onClick={submitRoll}>Roll d20</button>
      </section>
      <section className="chat-panel">
        <div className="activity-filters" aria-label="Activity filters">
          {(["ALL", "CHAT", "ROLL"] as const).map((item) => (
            <button key={item} type="button" className={filter === item ? "activity-filter active" : "activity-filter"} onClick={() => setFilter(item)}>
              {item === "ALL" ? "All Activity" : item === "CHAT" ? "Chat" : "Rolls"}
            </button>
          ))}
        </div>
        <div className="chat-messages" aria-live="polite">
          {activity.map((item) => (
            <article className={`chat-message ${item.type === "ROLL" ? "roll-message" : ""}`} key={item.id}>
              <div><strong>{item.username}</strong>{item.visibility === "PRIVATE" && <span className="visibility-private">Private</span>}<time>{new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div>
              {item.type === "CHAT" ? (
                <p>{item.content.message}</p>
              ) : (
                <p><span className="roll-type">Roll</span>{item.characterId ? ` · ${characters.find((character) => character.id === item.characterId)?.name ?? "Campaign character"}` : ""} {item.content.description ? `${item.content.description}: ` : ""}{item.content.stat} {item.content.total} - {item.content.degree} <small>(dice {item.content.diceResults?.join(", ")})</small></p>
              )}
            </article>
          ))}
          {!error && activity.length === 0 && <p className="chat-empty">No campaign activity yet.</p>}
          {nextCursor && <button className="load-more" type="button" disabled={loadingMore} onClick={() => void loadActivity(nextCursor)}>{loadingMore ? "Loading..." : "Load older activity"}</button>}
          {error && <p className="form-error" role="alert">{error}</p>}
        </div>
        <form className="chat-form" onSubmit={submit}>
          <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} placeholder="Write a message..." aria-label="Chat message" />
          <button className="primary-button" type="submit" disabled={!message.trim()}>Send</button>
        </form>
      </section>
    </main>
  );
}
