import { PrismaClient } from "@prisma/client";
import type { AuthRepositories } from "./types.js";

export function createPrismaAuthRepositories(prisma: PrismaClient): AuthRepositories {
  return {
    async findUserByEmail(email) {
      return prisma.user.findUnique({ where: { email } });
    },
    async findUserById(id) {
      return prisma.user.findUnique({ where: { id } });
    },
    async createUser(input) {
      return prisma.user.create({ data: input });
    },
    async updateUser(id, input) {
      return prisma.user.update({ where: { id }, data: input });
    },
    async findSessionByTokenHash(tokenHash) {
      return prisma.session.findUnique({ where: { tokenHash } });
    },
    async createSession(input) {
      return prisma.session.create({ data: input });
    },
    async deleteSessionByTokenHash(tokenHash) {
      await prisma.session.deleteMany({ where: { tokenHash } });
    },
    async deleteExpiredSessions() {
      await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    }
  };
}
