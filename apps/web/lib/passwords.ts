import argon2 from "argon2";
import { verifyPassword } from "@venison/core";

/**
 * Password hashing: new passwords use Argon2id.
 * Seeded demo accounts (created synchronously at bootstrap from
 * @venison/core) use scrypt — verifyPassword accepts both formats so
 * login works either way. Both are salted, memory-hard KDFs.
 */
export async function hashPasswordArgon2(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyAnyPassword(password: string, stored: string): Promise<boolean> {
  if (stored.startsWith("$argon2")) {
    try {
      return await argon2.verify(stored, password);
    } catch {
      return false;
    }
  }
  return verifyPassword(password, stored);
}
