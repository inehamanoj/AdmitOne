import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors/app.error';
import type { PublicUser, UserRepository } from '../repositories/user.repository';

const BCRYPT_SALT_ROUNDS = 10;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
}

export interface AuthService {
  register(input: RegisterInput): Promise<PublicUser>;
  login(input: LoginInput): Promise<LoginResult>;
}

/**
 * Creates the authentication service with an injected user repository.
 */
export function createAuthService(userRepository: UserRepository): AuthService {
  return {
    /**
     * Registers a new user with a bcrypt-hashed password and normalized email.
     */
    async register(input: RegisterInput): Promise<PublicUser> {
      const normalizedEmail = input.email.trim().toLowerCase();
      const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

      return userRepository.create({
        name: input.name.trim(),
        email: normalizedEmail,
        passwordHash,
      });
    },

    /**
     * Authenticates a user by email and password and returns a signed JWT.
     */
    async login(input: LoginInput): Promise<LoginResult> {
      const normalizedEmail = input.email.trim().toLowerCase();
      const user = await userRepository.findByEmail(normalizedEmail);

      if (!user) {
        throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
      }

      const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
      if (!passwordMatches) {
        throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
      }

      const token = jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn,
      });

      return { token };
    },
  };
}
