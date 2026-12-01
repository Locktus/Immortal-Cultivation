export interface AuthUser {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthSession {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface AuthRepositories {
  findUserByEmail(email: string): Promise<AuthUser | null>;
  findUserById(id: string): Promise<AuthUser | null>;
  createUser(input: { email: string; username: string; passwordHash: string }): Promise<AuthUser>;
  updateUser(id: string, input: { username: string }): Promise<AuthUser>;
  findSessionByTokenHash(tokenHash: string): Promise<AuthSession | null>;
  createSession(input: { tokenHash: string; userId: string; expiresAt: Date }): Promise<AuthSession>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  deleteExpiredSessions(): Promise<void>;
}
