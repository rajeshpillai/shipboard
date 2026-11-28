import 'server-only';

// Slows down password guessing: at most `limit` failed tries per key
// (email + address) in a window. Kept in memory: fine for one server.
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; until: number }>();

export function tooManyFailures(key: string, limit = 5) {
  const entry = failures.get(key);
  if (!entry || entry.until < Date.now()) return false;
  return entry.count >= limit;
}

export function recordFailure(key: string) {
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || entry.until < now) failures.set(key, { count: 1, until: now + WINDOW_MS });
  else entry.count++;
}

export function clearFailures(key: string) {
  failures.delete(key);
}
