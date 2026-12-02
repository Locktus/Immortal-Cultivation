import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { io, Socket } from "socket.io-client";

interface ActivityItem {
  id: string;
  username: string;
  characterId?: string | null;
  type: "CHAT" | "ROLL";
  visibility: "PUBLIC" | "PRIVATE";
  content: {
    message?: string;
    rollTypeId?: string;
    stat?: string;
    total?: number;
    degree?: string;
    diceResults?: number[];
    description?: string;
    attacker?: { name: string; basePowerLevel: number; combinedMultiplier: number; flatModifier: number; diceTotal: number; finalPowerLevel: number; dice: number[]; diceMode: string };
    defender?: { name: string; basePowerLevel: number; combinedMultiplier: number; flatModifier: number; diceTotal: number; finalPowerLevel: number; dice: number[]; diceMode: string };
    winner?: string;
    marginPercent?: number | null;
    severity?: string;
    complication?: boolean;
    requiresGmRuling?: boolean;
    damage?: { target: string; dice: number[]; damageRank: number; total: number } | null;
  };
  createdAt: string;
}

type RollMode = "CORE" | "COMBAT";
type CombatCondition = "NORMAL" | "ADVANTAGE" | "PRESSURE";
type CombatantSide = "attacker" | "defender";
type ElementalFactor = "NONE" | "ADVANTAGE" | "DISADVANTAGE";

interface CombatantForm {
  name: string;
  statRank: string;
  statOverflow: string;
  realmBonus: string;
  comboAllies: string;
  environmentalBonus: string;
  flatModifier: string;
  otherMultiplier: string;
  attackSpeedRank: string;
  damageRank: string;
  condition: CombatCondition;
  elementalFactor: ElementalFactor;
  techniqueCounter: boolean;
  advantageSources: string;
  pressureSources: string;
}

const TALENT_ROLL_BONUS = [0, 1, 2, 3, 5, 8] as const;
const TALENT_RANKS = ["Inferior", "Average", "Superior", "Supreme", "Saint", "God"] as const;
const TALENT_RANK_OPTIONS = TALENT_RANKS.map((rank, index) => [
  String(TALENT_ROLL_BONUS[index]),
  `${rank} (+${TALENT_ROLL_BONUS[index]})`
]);

const initialCombatants: Record<CombatantSide, CombatantForm> = {
  attacker: { name: "Your side", statRank: "3", statOverflow: "0", realmBonus: "1", comboAllies: "0", environmentalBonus: "0", flatModifier: "0", otherMultiplier: "1", attackSpeedRank: "3", damageRank: "3", condition: "NORMAL", elementalFactor: "NONE", techniqueCounter: false, advantageSources: "", pressureSources: "" },
  defender: { name: "Opponent", statRank: "3", statOverflow: "0", realmBonus: "1", comboAllies: "0", environmentalBonus: "0", flatModifier: "0", otherMultiplier: "1", attackSpeedRank: "3", damageRank: "3", condition: "NORMAL", elementalFactor: "NONE", techniqueCounter: false, advantageSources: "", pressureSources: "" }
};

function parseSources(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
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
  const [rollMode, setRollMode] = useState<RollMode>("CORE");
  const [rollStat, setRollStat] = useState("strength");
  const [rollRank, setRollRank] = useState("2");
  const [rollOverflow, setRollOverflow] = useState("0");
  const [rollStatHalfRank, setRollStatHalfRank] = useState(false);
  const [realmBonus, setRealmBonus] = useState("1");
  const [talentRankBonus, setTalentRankBonus] = useState("0");
  const [rollTalentHalfRank, setRollTalentHalfRank] = useState(false);
  const [rollOtherModifier, setRollOtherModifier] = useState("0");
  const [dn, setDn] = useState("12");
  const [rollCondition, setRollCondition] = useState("NORMAL");
  const [rollDescription, setRollDescription] = useState("");
  const [combatants, setCombatants] = useState(initialCombatants);
  const [realmAdvantageSide, setRealmAdvantageSide] = useState<"NONE" | "ATTACKER" | "DEFENDER">("NONE");
  const [realmGap, setRealmGap] = useState("0");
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
    connection.on("roll:error", (payload: { message?: string }) => {
      setError(payload.message ?? "Unable to process roll.");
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
    const shared = {
      campaignId,
      characterId: characterId || undefined,
      description: rollDescription,
      visibility: rollVisibility
    };
    if (rollMode === "CORE") {
      socket.emit("roll:submit", {
        ...shared,
        rollTypeId: "core-roll",
        stat: rollStat,
        statRank: Number(rollRank),
        statOverflow: Number(rollOverflow),
        statHalfRank: rollStatHalfRank,
        realmBonus: Number(realmBonus),
        talentBonus: Number(talentRankBonus),
        talentHalfRank: rollTalentHalfRank,
        otherModifier: Number(rollOtherModifier),
        difficultyNumber: Number(dn),
        condition: rollCondition
      });
      return;
    }

    const sidePayload = (side: CombatantSide) => {
      const form = combatants[side];
      const percentageBonuses = [
        ...(Number(form.comboAllies) > 0 ? [{ source: "Combo Synergy", percent: Number(form.comboAllies) * 10 }] : []),
        ...(Number(form.environmentalBonus) > 0 ? [{ source: "Environmental Resonance", percent: Number(form.environmentalBonus) }] : [])
      ];
      const multipliers = [
        ...(form.otherMultiplier === "1.2" ? [{ source: "Vital Energy", multiplier: 1.2 }] : form.otherMultiplier === "0.7" ? [{ source: "Hollowed", multiplier: 0.7 }] : []),
        ...(form.elementalFactor === "ADVANTAGE" ? [{ source: "Elemental Advantage", multiplier: 1.2 }] : form.elementalFactor === "DISADVANTAGE" ? [{ source: "Elemental Disadvantage", multiplier: 0.8 }] : []),
        ...(form.techniqueCounter ? [{ source: "Technique Counter", multiplier: 1.3 }] : []),
        { source: "Identity", multiplier: 1 }
      ];
      return {
        name: form.name,
        statRank: Number(form.statRank),
        statOverflow: Number(form.statOverflow),
        realmBonus: Number(form.realmBonus),
        percentageBonuses,
        multipliers,
        flatModifier: Number(form.flatModifier),
        attackSpeedRank: Number(form.attackSpeedRank),
        damageRank: Number(form.damageRank),
        condition: form.condition,
        advantageSources: parseSources(form.advantageSources),
        pressureSources: parseSources(form.pressureSources)
      };
    };
    socket.emit("roll:submit", {
      ...shared,
      rollTypeId: "combat-clash",
      attacker: sidePayload("attacker"),
      defender: sidePayload("defender"),
      realmAdvantageSide,
      realmGap: Number(realmGap)
    });
  }

  function updateCombatant(side: CombatantSide, field: keyof CombatantForm, value: string | boolean) {
    setCombatants((current) => ({
      ...current,
      [side]: { ...current[side], [field]: value }
    }));
  }

  function renderCombatant(side: CombatantSide) {
    const form = combatants[side];
    const label = side === "attacker" ? "Attacker" : "Defender";
    return (
      <fieldset className="combatant-fields">
        <legend>{label}</legend>
        <label>Name<input value={form.name} maxLength={80} onChange={(event) => updateCombatant(side, "name", event.target.value)} /></label>
        <label>Relevant stat rank<input type="number" min="1" max="7" value={form.statRank} onChange={(event) => updateCombatant(side, "statRank", event.target.value)} /></label>
        <label>Stat overflow<input type="number" min="0" step="1" value={form.statOverflow} onChange={(event) => updateCombatant(side, "statOverflow", event.target.value)} /></label>
        <label>Realm bonus<input type="number" min="1" max="28" value={form.realmBonus} onChange={(event) => updateCombatant(side, "realmBonus", event.target.value)} /></label>
        <label>Combo allies<input type="number" min="0" max="5" step="1" value={form.comboAllies} onChange={(event) => updateCombatant(side, "comboAllies", event.target.value)} /></label>
        <label>Environmental Resonance<select value={form.environmentalBonus} onChange={(event) => updateCombatant(side, "environmentalBonus", event.target.value)}><option value="0">None</option><option value="10">+10%</option><option value="20">+20%</option><option value="30">+30%</option><option value="40">+40%</option><option value="50">+50%</option></select></label>
        <label>Body state factor<select value={form.otherMultiplier} onChange={(event) => updateCombatant(side, "otherMultiplier", event.target.value)}><option value="1">None</option><option value="1.2">Vital Energy ×1.2</option><option value="0.7">Hollowed ×0.7</option></select></label>
        <label>Elemental factor<select value={form.elementalFactor} onChange={(event) => updateCombatant(side, "elementalFactor", event.target.value as ElementalFactor)}><option value="NONE">None</option><option value="ADVANTAGE">Advantage ×1.2</option><option value="DISADVANTAGE">Disadvantage ×0.8</option></select></label>
        <label className="checkbox-label"><input type="checkbox" checked={form.techniqueCounter} onChange={(event) => updateCombatant(side, "techniqueCounter", event.target.checked)} />Technique counter ×1.3</label>
        <label>Flat modifier<input type="number" min="-20" max="100" value={form.flatModifier} onChange={(event) => updateCombatant(side, "flatModifier", event.target.value)} /></label>
        <label>Attack Speed rank<input type="number" min="1" max="20" value={form.attackSpeedRank} onChange={(event) => updateCombatant(side, "attackSpeedRank", event.target.value)} /></label>
        <label>Damage rank<input type="number" min="1" max="20" value={form.damageRank} onChange={(event) => updateCombatant(side, "damageRank", event.target.value)} /></label>
        <label>Condition<select value={form.condition} onChange={(event) => updateCombatant(side, "condition", event.target.value as CombatCondition)}><option value="NORMAL">Normal</option><option value="ADVANTAGE">Advantage</option><option value="PRESSURE">Pressure</option></select></label>
        <label>Advantage sources (comma-separated)<input value={form.advantageSources} maxLength={400} onChange={(event) => updateCombatant(side, "advantageSources", event.target.value)} placeholder="e.g. superior position, perfect elemental alignment" /></label>
        <label>Pressure sources (comma-separated)<input value={form.pressureSources} maxLength={400} onChange={(event) => updateCombatant(side, "pressureSources", event.target.value)} placeholder="e.g. injury, exhaustion, realm suppression" /></label>
      </fieldset>
    );
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign</p><h1>Chat & Rolls</h1></div>
      <section className="roll-panel">
        <div className="roll-mode-tabs" aria-label="Roll type">
          <button type="button" className={rollMode === "CORE" ? "activity-filter active" : "activity-filter"} onClick={() => setRollMode("CORE")}>Core Roll</button>
          <button type="button" className={rollMode === "COMBAT" ? "activity-filter active" : "activity-filter"} onClick={() => setRollMode("COMBAT")}>Combat Exchange</button>
        </div>
        <h2>{rollMode === "CORE" ? "Core Roll" : "Power Level Clash"}</h2>
        <div className="roll-controls">
          <select aria-label="Campaign character" value={characterId} onChange={(event) => setCharacterId(event.target.value)}><option value="">No character</option>{characters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}</select>
          <select aria-label="Roll visibility" value={rollVisibility} onChange={(event) => setRollVisibility(event.target.value as "PUBLIC" | "PRIVATE")}><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></select>
        </div>
        {rollMode === "CORE" ? <>
          <div className="roll-controls roll-core-controls">
            <select aria-label="Roll stat" value={rollStat} onChange={(event) => setRollStat(event.target.value)}><option value="strength">Strength</option><option value="agility">Agility</option><option value="willpower">Willpower</option></select>
            <input aria-label="Stat rank" type="number" min="1" max="7" value={rollRank} onChange={(event) => setRollRank(event.target.value)} />
            <input aria-label="Stat overflow" type="number" min="0" step="1" value={rollOverflow} onChange={(event) => setRollOverflow(event.target.value)} />
            <label className="checkbox-label"><input type="checkbox" checked={rollStatHalfRank} onChange={(event) => setRollStatHalfRank(event.target.checked)} />Stat has a ½ rank</label>
            <input aria-label="Realm bonus" type="number" min="1" max="28" value={realmBonus} onChange={(event) => setRealmBonus(event.target.value)} />
            <select aria-label="Talent rank bonus" value={talentRankBonus} onChange={(event) => setTalentRankBonus(event.target.value)}>{TALENT_RANK_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            <label className="checkbox-label"><input type="checkbox" checked={rollTalentHalfRank} onChange={(event) => setRollTalentHalfRank(event.target.checked)} />Talent has a ½ rank</label>
            <input aria-label="Difficulty Number" type="number" min="1" max="100" value={dn} onChange={(event) => setDn(event.target.value)} />
            <input aria-label="Other modifier" type="number" min="-20" max="20" value={rollOtherModifier} onChange={(event) => setRollOtherModifier(event.target.value)} />
            <select aria-label="Roll condition" value={rollCondition} onChange={(event) => setRollCondition(event.target.value)}><option value="NORMAL">Normal</option><option value="ADVANTAGE">Advantage</option><option value="PRESSURE">Pressure</option></select>
          </div>
          <p className="rules-note">Roll 1d20 + stat rank + half-rank (+1, when present) + realm bonus + applicable Talent rank bonus. Advantage keeps the higher of 2d20; Pressure keeps the lower.</p>
        </> : <>
          <p className="rules-note">Power Level = relevant stat rank × realm bonus, then percentage and other multipliers, flat modifiers, and the speed dice. Talents do not add to combat PL. Use Spirit Energy Control as the stat for spells and techniques; Defense does not reduce Stamina damage.</p>
          <div className="combatant-grid">{renderCombatant("attacker")}{renderCombatant("defender")}</div>
          <div className="roll-controls realm-gap-controls">
            <select aria-label="Higher realm side" value={realmAdvantageSide} onChange={(event) => {
              const side = event.target.value as "NONE" | "ATTACKER" | "DEFENDER";
              setRealmAdvantageSide(side);
              setRealmGap(side === "NONE" ? "0" : realmGap === "0" ? "1" : realmGap);
            }}><option value="NONE">Same realm</option><option value="ATTACKER">Attacker is higher realm</option><option value="DEFENDER">Defender is higher realm</option></select>
            <select aria-label="Major realm gap" value={realmGap} onChange={(event) => setRealmGap(event.target.value)} disabled={realmAdvantageSide === "NONE"}><option value="0">No realm gap</option><option value="1">One realm</option><option value="2">Two realms</option></select>
          </div>
        </>}
        <input className="roll-description" aria-label="Roll description" value={rollDescription} onChange={(event) => setRollDescription(event.target.value)} placeholder="Describe the roll" maxLength={500} />
        <button className="primary-button" type="button" onClick={submitRoll}>{rollMode === "CORE" ? "Roll d20" : "Resolve Exchange"}</button>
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
              ) : item.content.rollTypeId === "combat-clash" ? (
                <p><span className="roll-type">Combat</span>{item.content.description ? ` · ${item.content.description}` : ""}<br />
                  {item.content.attacker?.name}: {item.content.attacker?.basePowerLevel} × {item.content.attacker?.combinedMultiplier.toFixed(2)} + {item.content.attacker?.flatModifier} + {item.content.attacker?.diceTotal} = {item.content.attacker?.finalPowerLevel.toFixed(1)} ({item.content.attacker?.diceMode}: {item.content.attacker?.dice.join(", ")})<br />
                  {item.content.defender?.name}: {item.content.defender?.basePowerLevel} × {item.content.defender?.combinedMultiplier.toFixed(2)} + {item.content.defender?.flatModifier} + {item.content.defender?.diceTotal} = {item.content.defender?.finalPowerLevel.toFixed(1)} ({item.content.defender?.diceMode}: {item.content.defender?.dice.join(", ")})<br />
                  {item.content.winner === "DRAW" ? "Draw + complication" : `${item.content.winner === "ATTACKER" ? item.content.attacker?.name : item.content.defender?.name} wins`}
                  {item.content.severity === "UNRESOLVED" ? " · Margin unavailable; GM ruling required." : ` · ${item.content.severity} (${item.content.marginPercent?.toFixed(1)}% margin)`}
                  {item.content.damage && <> · {item.content.damage.target === "DEFENDER" ? item.content.defender?.name : item.content.attacker?.name} takes {item.content.damage.total} damage ({item.content.damage.dice.join(" + ")} + rank {item.content.damage.damageRank})</>}
                </p>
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
