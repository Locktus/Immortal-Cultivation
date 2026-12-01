import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

interface Member {
  id: string;
  userId: string;
  username: string;
  role: "GM" | "PLAYER";
  joinedAt: string;
}

export function CampaignMembers() {
  const { campaignId } = useParams();
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch(`/api/campaigns/${campaignId}/members`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? "Unable to load members.");
    setMembers(data.members);
  }

  useEffect(() => {
    load().catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load members."));
  }, [campaignId]);

  async function changeRole(userId: string, role: "GM" | "PLAYER") {
    const response = await fetch(`/api/campaigns/${campaignId}/members/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role })
    });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error?.message ?? "Unable to change member role.");
      return;
    }
    await load();
  }

  async function removeMember(userId: string) {
    if (!window.confirm("Remove this member from the campaign?")) return;
    const response = await fetch(`/api/campaigns/${campaignId}/members/${userId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error?.message ?? "Unable to remove member.");
      return;
    }
    await load();
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">GM Tools</p><h1>Campaign Members</h1></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <section className="member-list">
        {members.map((member) => (
          <article className="member-row" key={member.id}>
            <div><strong>{member.username}</strong><span>{member.role}</span></div>
            <div className="member-actions">
              <select aria-label={`Role for ${member.username}`} value={member.role} onChange={(event) => void changeRole(member.userId, event.target.value as "GM" | "PLAYER")}>
                <option value="PLAYER">Player</option>
                <option value="GM">GM</option>
              </select>
              {member.role !== "GM" && <button className="danger-button" type="button" onClick={() => void removeMember(member.userId)}>Remove</button>}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export function CampaignSettings() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [gmNotes, setGmNotes] = useState("");
  const [allowPrivate, setAllowPrivate] = useState(false);
  const [invitationCode, setInvitationCode] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/campaigns/${campaignId}`)
      .then((response) => response.json())
      .then((data) => {
        setName(data.campaign?.name ?? "");
        setDescription(data.campaign?.description ?? "");
        setGmNotes(data.campaign?.gmNotes ?? "");
        setAllowPrivate(data.campaign?.allowPlayerPrivateRolls ?? false);
      })
      .catch(() => setError("Unable to load campaign settings."));
  }, [campaignId]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    setError("");
    const response = await fetch(`/api/campaigns/${campaignId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, gmNotes, allowPlayerPrivateRolls: allowPrivate })
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error?.message ?? "Unable to save campaign settings.");
      return;
    }
    setStatus("Campaign settings saved.");
  }

  async function createInvitation() {
    setInvitationCode("");
    setError("");
    const response = await fetch(`/api/campaigns/${campaignId}/invitations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error?.message ?? "Unable to create invitation.");
      return;
    }
    setInvitationCode(data.invitation.code);
  }

  async function archive() {
    if (!window.confirm("Archive this campaign? It will leave campaign lists.")) return;
    const response = await fetch(`/api/campaigns/${campaignId}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error?.message ?? "Unable to archive campaign.");
      return;
    }
    navigate("/campaigns");
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">GM Tools</p><h1>Campaign Settings</h1></div>
      <section className="content-card">
        <form className="form-stack" onSubmit={save}>
          <label>Campaign Name<input value={name} onChange={(event) => setName(event.target.value)} minLength={1} maxLength={100} required /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={4} /></label>
          <label><span>Private GM Notes</span><textarea value={gmNotes} onChange={(event) => setGmNotes(event.target.value)} maxLength={10000} rows={7} /></label>
          <label className="checkbox-label"><input type="checkbox" checked={allowPrivate} onChange={(event) => setAllowPrivate(event.target.checked)} /> Allow players to make private rolls</label>
          {status && <p className="form-success" role="status">{status}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="button-row"><button className="primary-button" type="submit">Save Settings</button><button className="secondary-button" type="button" onClick={() => void createInvitation()}>Generate Invitation</button><button className="danger-button" type="button" onClick={() => void archive()}>Archive Campaign</button></div>
        </form>
        {invitationCode && <div className="invitation-result"><strong>Invitation code</strong><code>{invitationCode}</code></div>}
      </section>
    </main>
  );
}
