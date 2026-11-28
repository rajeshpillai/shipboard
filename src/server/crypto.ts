import 'server-only';
import { createHash, randomBytes } from 'node:crypto';

/** A short random id for rows and URLs, e.g. "k3J9xQ2mTa8w". */
export function newId() {
  return randomBytes(9).toString('base64url');
}

/** A long random secret: session tokens and invite links. */
export function newToken() {
  return randomBytes(32).toString('base64url');
}

/** We store only the hash of a token, so a leaked database can't log anyone in. */
export function sha256(text: string) {
  return createHash('sha256').update(text).digest('base64url');
}
