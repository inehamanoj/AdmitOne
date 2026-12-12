import type { PrismaClient, Role } from '../generated/prisma/client';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface UserRepository {
  create(data: CreateUserInput): Promise<PublicUser>;
}

/**
 * Creates a Prisma-backed user repository.
 */
export function createUserRepository(prisma: PrismaClient): UserRepository {
  return {
    async create(data: CreateUserInput): Promise<PublicUser> {
      return prisma.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash: data.passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });
    },
  };
}
