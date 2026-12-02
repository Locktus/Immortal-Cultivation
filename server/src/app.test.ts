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

  it("rejects oversized request bodies (C24 body-size limit)", async () => {
    const app = createApp(new MemoryAuthRepositories());
    const oversized = `{"padding":"${"x".repeat(2 * 1024 * 1024)}"}`;
    const response = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send(oversized);
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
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

    const created = await gm.post("/api/campaigns").send({ name: "Azure Mountains", description: "A cultivation campaign", allowPlayerPrivateRolls: true });
    expect(created.status).toBe(201);
    expect(created.body.campaign.name).toBe("Azure Mountains");
    expect(created.body.campaign.allowPlayerPrivateRolls).toBe(true);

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
    const personalHistory = await player.get(`/api/characters/${personal.id}/history`);
    expect(personalHistory.status).toBe(200);
    expect(personalHistory.body.history[0]).toMatchObject({
      userId: expect.any(String),
      eventType: "PROGRESSION",
      description: "Qi Gathering progression",
      previousData: {},
      newData: expect.objectContaining({ insight: 12, xp: 400 })
    });
    const clearStage = await player.patch(`/api/characters/${personal.id}/progression`).send({ stage: "" });
    expect(clearStage.status).toBe(200);
    expect(clearStage.body.character.characterData.progression.stage).toBe("");
    expect((await player.patch(`/api/characters/${personal.id}/progression`).send({ historyDescription: "No progression field" })).status).toBe(400);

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
    const progressionEntry = history.body.history.find((item: { eventType: string }) => item.eventType === "PROGRESSION");
    expect(progressionEntry.userId).toEqual(expect.any(String));
    expect(progressionEntry.previousData).toEqual({});
    expect(progressionEntry.newData).toMatchObject({ insight: 5, xp: 100 });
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
      statOverflow: 2,
      statHalfRank: true,
      realmBonus: 1,
      talentBonus: 2,
      talentHalfRank: true,
      otherModifier: 0,
      difficultyNumber: 12,
      condition: "NORMAL",
      visibility: "PUBLIC",
      description: "Recall a passage"
    });
    expect(publicRoll.status).toBe(201);
    expect(publicRoll.body.roll.content.diceResults).toHaveLength(1);
    expect(publicRoll.body.roll.content.finalModifier).toBe(12);
    expect(publicRoll.body.roll.content.modifiers.statOverflow).toBe(2);
    expect(publicRoll.body.roll.content.modifiers.talentHalfRank).toBe(true);

    const highOverflow = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "strength",
      statRank: 7,
      statOverflow: 101,
      realmBonus: 1,
      talentBonus: 0,
      difficultyNumber: 12,
      condition: "NORMAL",
      visibility: "PUBLIC"
    });
    expect(highOverflow.status).toBe(201);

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
    expect(gmHistory.body.rolls).toHaveLength(3);
    const playerHistory = await player.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(playerHistory.body.rolls).toHaveLength(3);
    const playerBHistory = await playerB.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(playerBHistory.status).toBe(200);
    expect(playerBHistory.body.rolls).toHaveLength(2);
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
    expect(rolls.body.nextCursor).toBeNull();
    const firstPage = await player.get(`/api/campaigns/${campaign.id}/activity?filter=ALL&limit=1`);
    expect(firstPage.body.activity).toHaveLength(1);
    expect(firstPage.body.nextCursor).toEqual(expect.any(String));
    const secondPage = await player.get(`/api/campaigns/${campaign.id}/activity?filter=ALL&limit=1&cursor=${encodeURIComponent(firstPage.body.nextCursor)}`);
    expect(secondPage.body.activity).toHaveLength(1);
    expect(secondPage.body.activity[0].id).not.toBe(firstPage.body.activity[0].id);
    expect((await player.get(`/api/campaigns/${campaign.id}/activity?cursor=invalid`)).status).toBe(400);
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
    const godTalentBonus = await agent.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 3,
      realmBonus: 1,
      talentBonus: 8,
      difficultyNumber: 12,
      visibility: "PUBLIC"
    });
    expect(godTalentBonus.status).toBe(201);
    const invalidTalentBonus = await agent.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 3,
      realmBonus: 1,
      talentBonus: 9,
      difficultyNumber: 12,
      visibility: "PUBLIC"
    });
    expect(invalidTalentBonus.status).toBe(400);
    const invalidOverflow = await agent.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "willpower",
      statRank: 7,
      statOverflow: -1,
      realmBonus: 1,
      talentBonus: 1,
      difficultyNumber: 12,
      visibility: "PUBLIC"
    });
    expect(invalidOverflow.status).toBe(400);
    expect((await request(app).post(`/api/campaigns/${campaign.id}/rolls`).send({})).status).toBe(401);
  });

  it("accepts and persists Combat Clashes through REST", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "combat-rest-gm@example.com", "Combat REST GM");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Combat REST" })).body.campaign;
    const side = {
      name: "Cultivator",
      statRank: 4,
      statOverflow: 0,
      realmBonus: 1,
      percentageBonuses: [{ source: "Combo Synergy", percent: 10 }],
      multipliers: [{ source: "Elemental Advantage", multiplier: 1.2 }],
      flatModifier: 2,
      attackSpeedRank: 4,
      damageRank: 3,
      condition: "NORMAL"
    };
    const response = await gm.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "combat-clash",
      visibility: "PUBLIC",
      attacker: side,
      defender: { ...side, name: "Opponent", percentageBonuses: [], multipliers: [{ source: "Identity", multiplier: 1 }] },
      realmAdvantageSide: "NONE",
      realmGap: 0
    });

    expect(response.status).toBe(201);
    expect(response.body.roll.content).toMatchObject({
      rollTypeId: "combat-clash",
      attacker: { percentageTotal: 10, percentageBonuses: [{ source: "Combo Synergy", percent: 10 }] },
      winner: expect.any(String),
      severity: expect.any(String)
    });
    const history = await gm.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(history.body.rolls[0].content.rollTypeId).toBe("combat-clash");
  });

  it("returns full combat-clash outcome fields and enforces private-roll visibility on REST", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "combat-vis-gm@example.com", "Combat Visibility GM");
    const player = await registerAgent(app, "combat-vis-player@example.com", "Combat Visibility Player");
    const other = await registerAgent(app, "combat-vis-other@example.com", "Combat Visibility Other");
    const campaign = (await gm.post("/api/campaigns").send({ name: "Combat Visibility" })).body.campaign;
    const invitation = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await player.post(`/api/invitations/${invitation.code}/join`);
    const invitation2 = (await gm.post(`/api/campaigns/${campaign.id}/invitations`).send({})).body.invitation;
    await other.post(`/api/invitations/${invitation2.code}/join`);

    const side = {
      name: "Cultivator",
      statRank: 4,
      statOverflow: 0,
      realmBonus: 1,
      percentageBonuses: [],
      multipliers: [{ source: "Identity", multiplier: 1 }],
      flatModifier: 0,
      attackSpeedRank: 4,
      damageRank: 3,
      condition: "NORMAL"
    };
    const body = {
      rollTypeId: "combat-clash",
      attacker: side,
      defender: { ...side, name: "Opponent" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    };

    // Player private combat-clash is rejected until the GM allows it.
    const denied = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({ ...body, visibility: "PRIVATE" });
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("PRIVATE_ROLLS_NOT_ALLOWED");

    await gm.patch(`/api/campaigns/${campaign.id}`).send({ allowPlayerPrivateRolls: true });

    // Full outcome shape on a public combat-clash.
    const publicRoll = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({ ...body, visibility: "PUBLIC" });
    expect(publicRoll.status).toBe(201);
    expect(publicRoll.body.roll.content).toMatchObject({
      rollTypeId: "combat-clash",
      winner: expect.any(String),
      severity: expect.any(String),
      complication: expect.any(Boolean),
      requiresGmRuling: expect.any(Boolean),
      rulesVersion: "core-rulebook-final"
    });
    expect(publicRoll.body.roll.content).toHaveProperty("marginPercent");
    expect(publicRoll.body.roll.content).toHaveProperty("damage");
    expect(publicRoll.body.roll.content.attacker).toHaveProperty("finalPowerLevel");
    expect(publicRoll.body.roll.content.defender).toHaveProperty("finalPowerLevel");

    // Private combat-clash: visible to roller + GM, not other players; persisted.
    const privateRoll = await player.post(`/api/campaigns/${campaign.id}/rolls`).send({ ...body, visibility: "PRIVATE" });
    expect(privateRoll.status).toBe(201);
    expect(privateRoll.body.roll.visibility).toBe("PRIVATE");

    const gmHistory = await gm.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(gmHistory.body.rolls.some((r: { visibility: string; content: { rollTypeId: string } }) => r.visibility === "PRIVATE" && r.content.rollTypeId === "combat-clash")).toBe(true);
    const playerHistory = await player.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(playerHistory.body.rolls.some((r: { visibility: string }) => r.visibility === "PRIVATE")).toBe(true);
    const otherHistory = await other.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(otherHistory.body.rolls.some((r: { visibility: string }) => r.visibility === "PRIVATE")).toBe(false);
    expect(otherHistory.body.rolls.every((r: { content: { rollTypeId: string } }) => r.content.rollTypeId === "combat-clash")).toBe(true);
  });

  it("cancels Advantage + Pressure and records sources on Core Roll and combat-clash (C16)", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "c16-gm@example.com", "C16 GM");
    const campaign = (await gm.post("/api/campaigns").send({ name: "C16 Campaign" })).body.campaign;

    // Core Roll: Advantage + Pressure cancel to a single die; sources recorded.
    const core = await gm.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "core-roll",
      stat: "strength",
      statRank: 3,
      realmBonus: 1,
      talentBonus: 0,
      difficultyNumber: 12,
      visibility: "PUBLIC",
      condition: "ADVANTAGE",
      advantageSources: ["superior position"],
      pressureSources: ["injury", "exhaustion"]
    });
    expect(core.status).toBe(201);
    expect(core.body.roll.content.condition).toBe("NORMAL");
    expect(core.body.roll.content.conditionCancelled).toBe(true);
    expect(core.body.roll.content.advantageSources).toEqual(["superior position"]);
    expect(core.body.roll.content.pressureSources).toEqual(["injury", "exhaustion"]);
    expect(core.body.roll.content.diceResults).toHaveLength(1);

    // Combat clash: per-side cancellation before choosing combat dice.
    const side = {
      name: "Cultivator",
      statRank: 3,
      statOverflow: 0,
      realmBonus: 1,
      percentageBonuses: [],
      multipliers: [{ source: "Identity", multiplier: 1 }],
      flatModifier: 0,
      attackSpeedRank: 3,
      damageRank: 3,
      condition: "PRESSURE"
    };
    const combat = await gm.post(`/api/campaigns/${campaign.id}/rolls`).send({
      rollTypeId: "combat-clash",
      visibility: "PUBLIC",
      attacker: { ...side, advantageSources: ["duty"], pressureSources: ["fear"] },
      defender: { ...side, name: "Opponent", condition: "NORMAL" },
      realmAdvantageSide: "NONE",
      realmGap: 0
    });
    expect(combat.status).toBe(201);
    expect(combat.body.roll.content.attacker.condition).toBe("NORMAL");
    expect(combat.body.roll.content.attacker.conditionCancelled).toBe(true);
    expect(combat.body.roll.content.attacker.advantageSources).toEqual(["duty"]);
    expect(combat.body.roll.content.attacker.pressureSources).toEqual(["fear"]);
    expect(combat.body.roll.content.attacker.dice).toHaveLength(1);
  });
});


describe("C24 request safety", () => {
  async function registerAgent(app: ReturnType<typeof createApp>, email: string, username: string) {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({ email, username, password: "a-secure-password" });
    return agent;
  }

  it("replays idempotent rolls without duplicating persisted activity", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "c24-gm@example.com", "C24 GM");
    const campaign = (await gm.post("/api/campaigns").send({ name: "C24 Campaign" })).body.campaign;
    const body = { rollTypeId: "core-roll", stat: "strength", statRank: 3, realmBonus: 1, talentBonus: 0, difficultyNumber: 12, visibility: "PUBLIC" };

    const first = await gm.post(`/api/campaigns/${campaign.id}/rolls`).set("Idempotency-Key", "roll-1").send(body);
    expect(first.status).toBe(201);
    const replay = await gm.post(`/api/campaigns/${campaign.id}/rolls`).set("Idempotency-Key", "roll-1").send(body);
    expect(replay.status).toBe(201);
    expect(replay.headers["idempotency-replayed"]).toBe("true");
    expect(replay.body.roll.id).toBe(first.body.roll.id);

    // Same key + different body -> conflict.
    const conflict = await gm.post(`/api/campaigns/${campaign.id}/rolls`).set("Idempotency-Key", "roll-1").send({ ...body, difficultyNumber: 16 });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("IDEMPOTENCY_CONFLICT");

    const history = await gm.get(`/api/campaigns/${campaign.id}/rolls`);
    expect(history.body.rolls).toHaveLength(1); // no duplicate
  });

  it("makes chat submission idempotent (C24)", async () => {
    const app = createApp(
      new MemoryAuthRepositories(),
      new MemoryCharacterRepositories(),
      new MemoryCampaignRepositories(),
      new MemoryCampaignCharacterRepositories(),
      new MemoryActivityRepositories()
    );
    const gm = await registerAgent(app, "c24-chat@example.com", "C24 Chat");
    const campaign = (await gm.post("/api/campaigns").send({ name: "C24 Chat" })).body.campaign;
    const key = "chat-1";
    const a = await gm.post(`/api/campaigns/${campaign.id}/activity/chat`).set("Idempotency-Key", key).send({ message: "Hello" });
    const b = await gm.post(`/api/campaigns/${campaign.id}/activity/chat`).set("Idempotency-Key", key).send({ message: "Hello" });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    expect(b.body.activity.id).toBe(a.body.activity.id);
    expect(b.headers["idempotency-replayed"]).toBe("true");
    const activity = await gm.get(`/api/campaigns/${campaign.id}/activity`);
    expect(activity.body.activity.filter((x: { type: string }) => x.type === "CHAT")).toHaveLength(1);
  });

  it("rate limits sensitive POST endpoints (C24 -> 429)", async () => {
    const app = createApp(new MemoryAuthRepositories());
    let limited = false;
    for (let i = 0; i < 30; i++) {
      const res = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "wrong-password" });
      if (res.status === 429) { limited = true; expect(res.body.error.code).toBe("RATE_LIMITED"); break; }
    }
    expect(limited).toBe(true);
  });
});
