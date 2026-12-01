import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

/** Server-only. Encrypts a refresh token. It's tied to its owner, so it can't be decrypted as someone else's. */
export function encryptRefreshToken(refreshToken: string, userId: string, tokenKey: Buffer): string {
  const initializationVector = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, tokenKey, initializationVector);
  cipher.setAAD(Buffer.from(userId));
  const encryptedToken = Buffer.concat([cipher.update(refreshToken, "utf8"), cipher.final()]);
  return Buffer.concat([initializationVector, cipher.getAuthTag(), encryptedToken]).toString("base64");
}

/** Null when it can't be decrypted: the key changed, the value was altered, or it belongs to someone else. */
export function decryptRefreshToken(storedValue: string, userId: string, tokenKey: Buffer): string | null {
  try {
    const storedBytes = Buffer.from(storedValue, "base64");
    const authTagEnd = IV_BYTES + AUTH_TAG_BYTES;
    const decipher = createDecipheriv(ALGORITHM, tokenKey, storedBytes.subarray(0, IV_BYTES), {
      authTagLength: AUTH_TAG_BYTES,
    });
    decipher.setAAD(Buffer.from(userId));
    decipher.setAuthTag(storedBytes.subarray(IV_BYTES, authTagEnd));
    return Buffer.concat([decipher.update(storedBytes.subarray(authTagEnd)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
