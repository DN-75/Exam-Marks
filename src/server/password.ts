import { hash, verify } from '@node-rs/argon2';
import { validPassword } from '../domain/credentials.ts';

export async function hashPassword(password: string) {
  if (!validPassword(password)) throw new Error('Password must contain 8 to 128 characters.');
  return hash(password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 });
}

export async function verifyPassword(password: string, encodedHash: string) {
  return validPassword(password) && await verify(encodedHash, password);
}
