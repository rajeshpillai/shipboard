import 'server-only';
import { randomBytes } from 'node:crypto';

/** A short random id for rows and URLs, e.g. "k3J9xQ2mTa8w". */
export function newId() {
  return randomBytes(9).toString('base64url');
}
