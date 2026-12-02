import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

interface Campaign {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  allowPlayerPrivateRolls: boolean;
  createdAt: string;
}

export function CampaignLibrary() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/campaigns")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load campaigns.");
        setCampaigns(data.campaigns);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load campaigns."));
  }, []);

  return (
    <main className="page">
      <div className="page-heading library-heading">
        <div><p className="eyebrow">Campaign Hall</p><h1>My Campaigns</h1></div>
        <Link className="primary-button library-create" to="/campaigns/new">Create Campaign</Link>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="character-grid">
        {campaigns.map((campaign) => <article className="character-card" key={campaign.id}>
          <Link className="character-name" to={`/campaigns/${campaign.id}`}>{campaign.name}</Link>
          <p>{campaign.description || "No description yet."}</p>
        </article>)}
        {!error && campaigns.length === 0 && <section className="content-card empty-state"><p>You do not belong to any campaigns yet.</p></section>}
      </div>
    </main>
  );
}

export function CreateCampaign() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [allowPlayerPrivateRolls, setAllowPlayerPrivateRolls] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, allowPlayerPrivateRolls })
    });
    const data = await response.json();
    if (!response.ok) { setError(data.error?.message ?? "Unable to create campaign."); return; }
    navigate(`/campaigns/${data.campaign.id}`);
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign Hall</p><h1>Create Campaign</h1></div>
      <section className="content-card">
        <form className="form-stack" onSubmit={submit}>
          <label>Campaign Name<input value={name} onChange={(event) => setName(event.target.value)} minLength={1} maxLength={100} required /></label>
          <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={5} /></label>
          <label className="checkbox-label"><input type="checkbox" checked={allowPlayerPrivateRolls} onChange={(event) => setAllowPlayerPrivateRolls(event.target.checked)} />Allow players to make private rolls</label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="button-row"><button className="primary-button" type="submit">Create Campaign</button><Link className="secondary-button" to="/campaigns">Cancel</Link></div>
        </form>
      </section>
    </main>
  );
}

export function JoinCampaign() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function inspect() {
    setError("");
    const response = await fetch(`/api/invitations/${encodeURIComponent(code.trim())}`);
    const data = await response.json();
    if (!response.ok) { setError(data.error?.message ?? "Invitation is invalid."); return; }
    setStatus(`Invitation for ${data.invitation.campaignName}`);
  }

  async function join() {
    setError("");
    const response = await fetch(`/api/invitations/${encodeURIComponent(code.trim())}/join`, { method: "POST" });
    const data = await response.json();
    if (!response.ok) { setError(data.error?.message ?? "Unable to join campaign."); return; }
    setStatus(`Joined campaign ${data.campaignId}`);
  }

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign Hall</p><h1>Join Campaign</h1></div>
      <section className="content-card">
        <div className="form-stack">
          <label>Invitation Code<input value={code} onChange={(event) => setCode(event.target.value)} required /></label>
          {status && <p className="form-success" role="status">{status}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="button-row"><button className="primary-button" type="button" onClick={() => void inspect()}>Check Invitation</button><button className="secondary-button" type="button" onClick={() => void join()} disabled={!code.trim()}>Join Campaign</button></div>
        </div>
      </section>
    </main>
  );
}

export function CampaignOverview() {
  const { campaignId } = useParams();
  const [campaign, setCampaign] = useState<(Campaign & { role: string })>();
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/campaigns/${campaignId}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message ?? "Unable to load campaign.");
        setCampaign({ ...data.campaign, role: data.role });
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Unable to load campaign."));
  }, [campaignId]);

  return (
    <main className="page">
      <div className="page-heading"><p className="eyebrow">Campaign</p><h1>{campaign?.name ?? "Campaign Overview"}</h1></div>
      <section className="content-card">
        {error ? <p className="form-error" role="alert">{error}</p> : campaign ? <><p>{campaign.description || "No description yet."}</p><p>Role: {campaign.role}</p></> : <p>Loading campaign...</p>}
      </section>
    </main>
  );
}
