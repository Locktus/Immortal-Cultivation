import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { MemoryAuthRepositories } from "./auth/memory-repositories.js";
import { MemoryCharacterRepositories } from "./characters/memory-repositories.js";
import { MemoryCampaignRepositories } from "./campaigns/memory-repositories.js";
import { MemoryCampaignCharacterRepositories } from "./campaign-characters/memory-repositories.js";
import { MemoryActivityRepositories } from "./activity/memory-repositories.js";

function extractCookie(setCookie: string | string[] | undefined) {
  const cookie = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  return cookie?.split(";")[0];
}

describe("API foundation", () => {
  it("returns application health", async () => {
    const response = await request(createApp(new MemoryAuthRepositories())).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.timestamp).toBeTypeOf("string");
  });

  it("returns a structured response for unknown API routes", async () => {
    const response = await request(createApp(new MemoryAuthRepositories())).get("/api/not-a-route");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns a structured response for invalid JSON", async () => {
    const response = await request(createApp(new MemoryAuthRepositories()))
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{invalid");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });
});

describe("campaign management", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email,
      username,
      password: "a-secure-password"
    });
    return agent;
  }

  it("creates a campaign, assigns the creator GM, and lists it", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories(), new MemoryCampaignRepositories());
    const gm = await registerAgent(app, "gm@example.com", "GM Player");

    const created = await gm.post("/api/campaigns").send({ name: "Azure Mountains", description: "A cultivation campaign" });
    expect(created.status).toBe(201);
    expect(created.body.campaign.name).toBe("Azure Mountains");

    const details = await gm.get(`/api/campaigns/${created.body.campaign.id}`);
    expect(details.status).toBe(200);
    expect(details.body.role).toBe("GM");

    const list = await gm.get("/api/campaigns");
    expect(list.body.campaigns).toHaveLength(1);
  });

  it("creates, joins, revokes, and limits invitations", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories(), new MemoryCampaignRepositories());
    const gm = await registerAgent(app, "invite-gm@example.com", "Invitation GM");
    const player = await registerAgent(app, "invite-player@example.com", "Invitation Player");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Invitation Test" })).body.campaign;

    const invitation = await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({ maxUses: 1 });
    expect(invitation.status).toBe(201);
    const code = invitation.body.invitation.code;

    expect((await player.get(`/api/invitations/${code}`)).status).toBe(200);
    expect((await player.post(`/api/invitations/${code}/join`)).status).toBe(201);
    expect((await player.post(`/api/invitations/${code}/join`)).status).toBe(409);
    expect((await player.get(`/api/invitations/${code}`)).status).toBe(404);

    const revokeCampaign = (await gm.post("/api/campaigns").send({ name: "Revocation Test" })).body.campaign;
    const revokeInvitation = await gm.post(`/api/campaigns/${revokeCampaign.id}/invitations`).send({});
    expect((await gm.delete(`/api/invitations/${revokeInvitation.body.invitation.id}`)).status).toBe(204);
    expect((await player.get(`/api/invitations/${revokeInvitation.body.invitation.code}`)).status).toBe(404);
  });

  it("isolates campaigns and enforces GM-only member management", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories(), new MemoryCampaignRepositories());
    const gm = await registerAgent(app, "gm-only@example.com", "GM Only");
    const player = await registerAgent(app, "member-player@example.com", "Member Player");
    const outsider = await registerAgent(app, "outsider@example.com", "Outsider");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Private Campaign" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;

    await player.post(`/api/invitations/${invitation.code}/join`);
    expect((await player.get(`/api/campaigns/${campaign.id}`)).status).toBe(200);
    expect((await outsider.get(`/api/campaigns/${campaign.id}`)).status).toBe(404);
    expect((await player.patch(`/api/campaigns/${campaign.id}`).send({ name: "Hijacked" })).status).toBe(403);

    const members = (await gm.get(`/api/campaigns/${campaign.id}/members`)).body.members;
    const playerMember = members.find((member: { role: string }) => member.role === "PLAYER");
    expect(playerMember).toBeTruthy();
    expect((await player.delete(`/api/campaigns/${campaign.id}/members/${playerMember.userId}`)).status).toBe(403);

    expect((await gm.delete(`/api/campaigns/${campaign.id}/members/${playerMember.userId}`)).status).toBe(204);
  });
});

describe("authentication", () => {
  it("registers, retrieves the current user, updates the profile, and logs out", async () => {
    const app = createApp(new MemoryAuthRepositories());
    const agent = request.agent(app);

    const registration = await agent.post("/api/auth/register").send({
      email: "Player.One@Example.com",
      username: "Player One",
      password: "a-secure-password"
    });

    expect(registration.status).toBe(201);
    expect(registration.body.user.email).toBe("player.one@example.com");
    expect(registration.body.user).not.toHaveProperty("passwordHash");
    expect(extractCookie(registration.headers["set-cookie"])).toContain("ic_session=");

    const current = await agent.get("/api/auth/me");
    expect(current.status).toBe(200);
    expect(current.body.user.username).toBe("Player One");

    const update = await agent.patch("/api/users/me").send({ username: "Updated Player" });
    expect(update.status).toBe(200);
    expect(update.body.user.username).toBe("Updated Player");

    const logout = await agent.post("/api/auth/logout").send({});
    expect(logout.status).toBe(200);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  it("rejects duplicate accounts and invalid credentials", async () => {
    const app = createApp(new MemoryAuthRepositories());
    const registration = await request(app).post("/api/auth/register").send({
      email: "duplicate@example.com",
      username: "Duplicate",
      password: "a-secure-password"
    });
    expect(registration.status).toBe(201);

    const duplicate = await request(app).post("/api/auth/register").send({
      email: "duplicate@example.com",
      username: "Other",
      password: "another-secure-password"
    });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("EMAIL_EXISTS");

    const login = await request(app).post("/api/auth/login").send({
      email: "duplicate@example.com",
      password: "wrong-password"
    });
    expect(login.status).toBe(401);
    expect(login.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("logs in a registered account and protects account endpoints", async () => {
    const app = createApp(new MemoryAuthRepositories());
    await request(app).post("/api/auth/register").send({
      email: "login@example.com",
      username: "Login Player",
      password: "a-secure-password"
    });

    const agent = request.agent(app);
    const login = await agent.post("/api/auth/login").send({
      email: "login@example.com",
      password: "a-secure-password"
    });
    expect(login.status).toBe(200);

    const current = await agent.get("/api/auth/me");
    expect(current.status).toBe(200);

    const unauthenticated = await request(app).get("/api/auth/me");
    expect(unauthenticated.status).toBe(401);
  });

  it("validates registration and profile input", async () => {
    const app = createApp(new MemoryAuthRepositories());
    const registration = await request(app).post("/api/auth/register").send({
      email: "not-an-email",
      username: "x",
      password: "short"
    });
    expect(registration.status).toBe(400);
    expect(registration.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("campaign character copies", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("copies personal data independently across two campaigns", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories(), new MemoryCampaignRepositories(), new MemoryCampaignCharacterRepositories());
    const gm = await registerAgent(app, "copy-gm@example.com", "Copy GM");
    const player = await registerAgent(app, "copy-player@example.com", "Copy Player");
    const campaignA = (await gm.post("/api/campaigns").send({ name: "Campaign A" })).body.campaign;
    const campaignB = (await gm.post("/api/campaigns").send({ name: "Campaign B" })).body.campaign;
    await gm.post(`/api/campaigns/${campaignA.id}/invitations`).send({});
    const inviteB = (await gm.post(`/api/campaigns/${campaignB.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${inviteB.code}/join`);

    const personal = (await player.post("/api/characters").send({
      name: "Han Wei",
      characterData: { description: "Original" }
    })).body.character;

    const copyA = (await player.post(`/api/campaigns/${campaignB.id}/characters/from-personal/${personal.id}`)).body.character;
    expect(copyA.sourcePersonalCharacterId).toBe(personal.id);
    expect(copyA.characterData.description).toBe("Original");

    const edited = await player.patch(`/api/campaigns/${campaignB.id}/characters/${copyA.id}`).send({
      name: "Campaign Han",
      characterData: { description: "Campaign copy edit" }
    });
    expect(edited.status).toBe(200);

    const personalAfter = (await player.get(`/api/characters/${personal.id}`)).body.character;
    expect(personalAfter.characterData.description).toBe("Original");
    expect(personalAfter.name).toBe("Han Wei");

    await player.delete(`/api/campaigns/${campaignB.id}/characters/${copyA.id}`);
    expect((await player.get(`/api/characters/${personal.id}`)).status).toBe(200);
    expect((await gm.get(`/api/campaigns/${campaignA.id}/characters`)).status).toBe(200);
  });

  it("allows GM edits but prevents one player from editing another player's copy", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories(), new MemoryCampaignRepositories(), new MemoryCampaignCharacterRepositories());
    const gm = await registerAgent(app, "cc-gm@example.com", "CC GM");
    const playerA = await registerAgent(app, "cc-player-a@example.com", "CC Player A");
    const playerB = await registerAgent(app, "cc-player-b@example.com", "CC Player B");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Character Campaign" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await playerA.post(`/api/invitations/${invitation.code}/join`);

    const invitationB = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await playerB.post(`/api/invitations/${invitationB.code}/join`);

    const owned = (await playerA.post(`/api/campaigns/${campaign.id}/characters`).send({
      name: "Owned Character",
      characterData: { description: "A only" }
    })).body.character;

    expect((await playerB.patch(`/api/campaigns/${campaign.id}/characters/${owned.id}`).send({ name: "Stolen" })).status).toBe(403);
    expect((await gm.patch(`/api/campaigns/${campaign.id}/characters/${owned.id}`).send({ name: "GM Edit" })).status).toBe(200);

    const history = await playerA.get(`/api/campaigns/${campaign.id}/characters/${owned.id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.history.length).toBeGreaterThan(0);
  });
});

describe("campaign chat activity", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("persists public chat and filters activity to campaign members", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "chat-gm@example.com", "Chat GM");
    const player = await registerAgent(app, "chat-player@example.com", "Chat Player");
    const outsider = await registerAgent(app, "chat-outsider@example.com", "Chat Outsider");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Chat Campaign" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);

    const sent = await player.post(`/api/campaigns/${campaign.id}/activity/chat`).send({ message: "The gate stands open." });
    expect(sent.status).toBe(201);
    expect(sent.body.activity.username).toBe("Chat Player");
    expect(sent.body.activity.visibility).toBe("PUBLIC");

    const gmActivity = await gm.get(`/api/campaigns/${campaign.id}/activity?limit=50`);
    expect(gmActivity.status).toBe(200);
    expect(gmActivity.body.activity).toHaveLength(1);
    expect(gmActivity.body.activity[0].content.message).toBe("The gate stands open.");

    expect((await outsider.get(`/api/campaigns/${campaign.id}/activity`)).status).toBe(404);
  });

  it("validates chat length and rejects unauthenticated submission", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const agent = await registerAgent(app, "chat-validation@example.com", "Chat Validator");
    const campaign = (await agent.post("/api/campaigns").send({ name: "Validation Chat" })).body.campaign;

    const empty = await agent.post(`/api/campaigns/${campaign.id}/activity/chat`).send({ message: " " });
    expect(empty.status).toBe(400);

    const tooLong = await agent.post(`/api/campaigns/${campaign.id}/activity/chat`).send({ message: "x".repeat(2001) });
    expect(tooLong.status).toBe(400);

    expect((await request(app).post(`/api/campaigns/${campaign.id}/activity/chat`).send({ message: "Hello" })).status).toBe(401);
  });
});

describe("personal character library", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email,
      username,
      password: "a-secure-password"
    });
    return agent;
  }

  it("creates, lists, updates, duplicates, and deletes independent characters", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "owner@example.com", "Owner");

    const created = await agent.post("/api/characters").send({
      name: "Han Wei",
      characterData: { description: "A wandering cultivator" }
    });
    expect(created.status).toBe(201);
    const characterId = created.body.character.id;

    const list = await agent.get("/api/characters");
    expect(list.status).toBe(200);
    expect(list.body.characters).toHaveLength(1);

    const updated = await agent.patch(`/api/characters/${characterId}`).send({
      name: "Han Wei Renamed",
      characterData: { description: "Updated description" }
    });
    expect(updated.status).toBe(200);
    expect(updated.body.character.name).toBe("Han Wei Renamed");

    const duplicated = await agent.post(`/api/characters/${characterId}/duplicate`).send({});
    expect(duplicated.status).toBe(201);
    expect(duplicated.body.character.id).not.toBe(characterId);
    expect(duplicated.body.character.name).toBe("Han Wei Renamed (Copy)");

    await agent.delete(`/api/characters/${characterId}`).send({});
    const deletedLookup = await agent.get(`/api/characters/${characterId}`);
    expect(deletedLookup.status).toBe(404);

    const remaining = await agent.get("/api/characters");
    expect(remaining.body.characters).toHaveLength(1);
  });

  it("prevents one user from viewing or changing another user's character", async () => {
    const auth = new MemoryAuthRepositories();
    const characters = new MemoryCharacterRepositories();
    const app = createApp(auth, characters);
    const owner = await registerAgent(app, "owner2@example.com", "Owner Two");
    const other = await registerAgent(app, "other2@example.com", "Other Two");

    const created = await owner.post("/api/characters").send({
      name: "Private Character",
      characterData: { description: "Owner only" }
    });
    const characterId = created.body.character.id;

    expect((await other.get("/api/characters")).body.characters).toHaveLength(0);
    expect((await other.get(`/api/characters/${characterId}`)).status).toBe(404);
    expect((await other.patch(`/api/characters/${characterId}`).send({ name: "Stolen" })).status).toBe(404);
    expect((await other.delete(`/api/characters/${characterId}`).send({})).status).toBe(404);
  });

  it("requires authentication and validates character input", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());

    expect((await request(app).get("/api/characters")).status).toBe(401);

    const agent = await registerAgent(app, "validation@example.com", "Validator");
    const invalid = await agent.post("/api/characters").send({ name: " " });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("saves and resumes an unresolved character draft", async () => {
    const app = createApp(new MemoryAuthRepositories(), new MemoryCharacterRepositories());
    const agent = await registerAgent(app, "draft@example.com", "Draft Player");

    const created = await agent.post("/api/characters").send({
      name: "Unnamed Character",
      rulesVersion: "codex-working-draft-source-extracted",
      characterData: {
        creation: {
          status: "DRAFT",
          currentStep: 0,
          completedSteps: [0],
          identity: { name: "Lin Yue", age: "20", description: "Draft identity" },
          rulesStatus: "NOT_REVIEWED"
        }
      }
    });
    expect(created.status).toBe(201);
    expect(created.body.character.rulesVersion).toBe("codex-working-draft-source-extracted");
    const characterId = created.body.character.id;

    const updated = await agent.patch(`/api/characters/${characterId}`).send({
      rulesVersion: "codex-working-draft-source-extracted",
      characterData: {
        creation: {
          status: "DRAFT",
          currentStep: 1,
          completedSteps: [0],
          identity: { name: "Lin Yue", age: "21", description: "Resumed identity" },
          rulesStatus: "NOT_REVIEWED"
        }
      }
    });
    expect(updated.status).toBe(200);
    expect(updated.body.character.characterData.creation.currentStep).toBe(1);
    expect(updated.body.character.characterData.creation.rulesStatus).toBe("NOT_REVIEWED");

    const resumed = await agent.get(`/api/characters/${characterId}`);
    expect(resumed.status).toBe(200);
    expect(resumed.body.character.characterData.creation.identity.age).toBe("21");
  });
});

describe("GM tools", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("keeps GM notes private and allows GM settings and invitations", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "tools-gm@example.com", "Tools GM");
    const player = await registerAgent(app, "tools-player@example.com", "Tools Player");
    const campaign = (await gm.post("/api/campaigns").send({ name: "GM Tools Campaign" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);

    const saved = await gm.patch(`/api/campaigns/${campaign.id}`).send({
      name: "GM Tools Updated",
      gmNotes: "Secret GM plan",
      allowPlayerPrivateRolls: true
    });
    expect(saved.status).toBe(200);
    expect(saved.body.campaign.gmNotes).toBe("Secret GM plan");

    const gmView = await gm.get(`/api/campaigns/${campaign.id}`);
    expect(gmView.body.campaign.gmNotes).toBe("Secret GM plan");
    const playerView = await player.get(`/api/campaigns/${campaign.id}`);
    expect(playerView.body.campaign).not.toHaveProperty("gmNotes");

    const members = await gm.get(`/api/campaigns/${campaign.id}/members`);
    expect(members.status).toBe(200);
    expect(members.body.members).toHaveLength(2);
  });

  it("rejects GM-only settings and invitations from players", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "tools-gm2@example.com", "Tools GM 2");
    const player = await registerAgent(app, "tools-player2@example.com", "Tools Player 2");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Restricted Tools" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);

    expect((await player.patch(`/api/campaigns/${campaign.id}`).send({ gmNotes: "Stolen" })).status).toBe(403);
    expect((await player.post(`/api/campaigns/${campaign.id}/invitations`).send({})).status).toBe(403);
  });
});

describe("character progression", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("updates personal progression and campaign progression with snapshots", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const player = await registerAgent(app, "progress-player@example.com", "Progress Player");
    const personal = (await player.post("/api/characters").send({ name: "Progress Character", characterData: {} })).body.character;

    const personalUpdate = await player.patch(`/api/characters/${personal.id}/progression`).send({
      insight: 12,
      xp: 400,
      stage: "Qi Gathering Middle",
      stageXPProgress: 400,
      spiritDCR: 44,
      historyDescription: "Qi Gathering progression"
    });
    expect(personalUpdate.status).toBe(200);
    expect(personalUpdate.body.character.characterData.progression.insight).toBe(12);

    const gm = await registerAgent(app, "progress-gm@example.com", "Progress GM");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Progress Campaign" })).body.campaign;
    const gmCharacter = (await gm.post(`/api/campaigns/${campaign.id}/characters`).send({ name: "GM Progress Character", characterData: {} })).body.character;
    const update = await gm.patch(`/api/campaigns/${campaign.id}/characters/${gmCharacter.id}/progression`).send({
      insight: 5,
      xp: 100,
      bodyDCR: 8,
      historyDescription: "Bone-Refining training"
    });
    expect(update.status).toBe(200);
    const history = await gm.get(`/api/campaigns/${campaign.id}/characters/${gmCharacter.id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.history.some((item: { eventType: string }) => item.eventType === "PROGRESSION")).toBe(true);
  });

  it("rejects invalid progression values", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const agent = await registerAgent(app, "progress-invalid@example.com", "Progress Invalid");
    const character = (await agent.post("/api/characters").send({ name: "Invalid Progress", characterData: {} })).body.character;
    const response = await agent.patch(`/api/characters/${character.id}/progression`).send({ insight: -1 });
    expect(response.status).toBe(400);
  });
});

describe("campaign dice rolls", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("creates public and GM-visible private rolls through REST", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "roll-gm@example.com", "Roll GM");
    const player = await registerAgent(app, "roll-player@example.com", "Roll Player");
    const outsider = await registerAgent(app, "roll-outsider@example.com", "Roll Outsider");
    const playerB = await registerAgent(app, "roll-player-b@example.com", "Roll Player B");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Roll Campaign", allowPlayerPrivateRolls: true })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);
    await playerB.post(`/api/invitations/${invitation.code}/join`);
    await gm.patch(`/api/campaigns/${campaign.id}`).send({ allowPlayerPrivateRolls: true });

    const publicRoll = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 5,
      statHalfRank: true,
      realmBonus: 1,
      talentBonus: 2,
      otherModifier: 0,
      difficultyNumber: 12,
      condition: "NORMAL",
      visibility: "PUBLIC",
      description: "Recall a passage"
    });
    expect(publicRoll.status).toBe(201);
    expect(publicRoll.body.roll.content.diceResults).toHaveLength(1);
    expect(publicRoll.body.roll.content.finalModifier).toBe(9);

    const privateRoll = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 5,
      realmBonus: 1,
      talentBonus: 1,
      difficultyNumber: 16,
      condition: "ADVANTAGE",
      visibility: "PRIVATE"
    });
    expect(privateRoll.status).toBe(201);
    expect(privateRoll.body.roll.visibility).toBe("PRIVATE");

    expect((await outsider.get(`/api/campaigns/${campaign.id}/rolls`)).status).toBe(404);
    const gmHistory = await gm.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(gmHistory.status).toBe(200);
    expect(gmHistory.body.rolls).toHaveLength(2);
    const playerHistory = await player.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(playerHistory.body.rolls).toHaveLength(2);
    const playerBHistory = await playerB.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(playerBHistory.status).toBe(200);
    expect(playerBHistory.body.rolls).toHaveLength(1);
    expect(playerBHistory.body.rolls[0].visibility).toBe("PUBLIC");
  });

  it("returns combined chat and rolls with filters and private visibility", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "combined-gm@example.com", "Combined GM");
    const player = await registerAgent(app, "combined-player@example.com", "Combined Player");
    const outsider = await registerAgent(app, "combined-outsider@example.com", "Combined Outsider");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Combined Campaign" })).body.campaign;
    await gm.patch(`/api/campaigns/${campaign.id}`).send({ allowPlayerPrivateRolls: true });
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);

    await player.post(`/api/campaigns/${campaign.id}/activity/chat`).send({ message: "Ready" });
    await player.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll", stat: "agility", statRank: 3, realmBonus: 1,
      talentBonus: 1, difficultyNumber: 12, condition: "NORMAL", visibility: "PRIVATE"
    });

    const all = await player.get(`/api/campaigns/${campaign.id}/activity?filter=ALL&limit=50`);
    expect(all.status).toBe(200);
    expect(all.body.activity).toHaveLength(2);
    expect(all.body.activity.some((item: { type: string }) => item.type === "CHAT")).toBe(true);
    expect(all.body.activity.some((item: { type: string }) => item.type === "ROLL")).toBe(true);

    const rolls = await player.get(`/api/campaigns/${campaign.id}/activity?filter=ROLL`);
    expect(rolls.body.activity).toHaveLength(1);
    const chat = await player.get(`/api/campaigns/${campaign.id}/activity?filter=CHAT`);
    expect(chat.body.activity).toHaveLength(1);
    expect((await outsider.get(`/api/campaigns/${campaign.id}/activity`)).status).toBe(404);

    const gmView = await gm.get(`/api/campaigns/${campaign.id}/activity?filter=ALL`);
    expect(gmView.body.activity.some((item: { visibility: string }) => item.visibility === "PRIVATE")).toBe(true);
  });

  it("rejects invalid rolls and unauthenticated submissions", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const agent = await registerAgent(app, "roll-invalid@example.com", "Roll Invalid");
    const campaign = (await agent.post("/api/campaigns").send({ name: "Invalid Rolls" })).body.campaign;
    const invalid = await agent.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "made-up-roll",
      stat: "willpower",
      statRank: 5,
      realmBonus: 1,
      talentBonus: 1,
      difficultyNumber: 12,
      visibility: "PUBLIC"
    });
    expect(invalid.status).toBe(400);
    const invalidTalentBonus = await agent.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 3,
      realmBonus: 1,
      talentBonus: 6,
      difficultyNumber: 12,
      visibility: "PUBLIC"
    });
    expect(invalidTalentBonus.status).toBe(400);
    expect((await request(app).post(`/api/campaigns/${campaign.id}/rolls`).send({})).status).toBe(401);
  });
});
