import 'server-only';
import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

// Argon2id with the OWASP minimum: 19 MiB of memory, 2 passes, 1 lane.
const PARAMS = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };

function derive(password: string, nonce: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    argon2('argon2id', { message: password, nonce, ...PARAMS }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}

/** Returns "argon2id$<salt>$<hash>": the salt is stored next to the hash. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return ['argon2id', salt.toString('base64url'), hash.toString('base64url')].join('$');
}

export async function verifyPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split('$');
  if (kind !== 'argon2id' || !salt || !hash) return false;
  const actual = await derive(password, Buffer.from(salt, 'base64url'));
  const expected = Buffer.from(hash, 'base64url');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
