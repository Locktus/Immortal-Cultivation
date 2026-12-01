import { randomUUID } from "node:crypto";
import type { AuthRepositories, AuthSession, AuthUser } from "./types.js";

export class MemoryAuthRepositories implements AuthRepositories {
  private readonly users = new Map<string, AuthUser>();
  private readonly sessions = new Map<string, AuthSession>();

  async findUserByEmail(email: string) {
    return [...this.users.values()].find((user) => user.email === email) ?? null;
  }

  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }

  async createUser(input: { email: string; username: string; passwordHash: string }) {
    const now = new Date();
    const user: AuthUser = {
      id: randomUUID(),
      email: input.email,
      username: input.username,
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, input: { username: string }) {
    const existing = this.users.get(id);
    if (!existing) throw new Error("User not found");
    const updated = { ...existing, username: input.username, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async findSessionByTokenHash(tokenHash: string) {
    return this.sessions.get(tokenHash) ?? null;
  }

  async createSession(input: { tokenHash: string; userId: string; expiresAt: Date }) {
    const session: AuthSession = {
      id: randomUUID(),
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      createdAt: new Date()
    };
    this.sessions.set(session.tokenHash, session);
    return session;
  }

  async deleteSessionByTokenHash(tokenHash: string) {
    this.sessions.delete(tokenHash);
  }

  async deleteExpiredSessions() {
    const now = Date.now();
    for (const [tokenHash, session] of this.sessions) {
      if (session.expiresAt.getTime() <= now) this.sessions.delete(tokenHash);
    }
  }
}
