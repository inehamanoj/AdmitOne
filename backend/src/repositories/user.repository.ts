import { Prisma, type PrismaClient, type Role } from '../generated/prisma/client';
import { ConflictError } from '../errors/app.error';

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
      try {
        return await prisma.user.create({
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
      } catch (err: unknown) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new ConflictError('An account with this email already exists');
        }
        throw err;
      }
    },
  };
}
