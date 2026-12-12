import bcrypt from 'bcrypt';
import type { PublicUser, UserRepository } from '../repositories/user.repository';

const BCRYPT_SALT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthService {
  register(input: RegisterInput): Promise<PublicUser>;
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
  };
}
