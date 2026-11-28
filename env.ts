import * as v from 'valibot';

// The typed env schema. `server` vars are read from process.env when the
// server boots (never baked into the bundle); `client` vars need the VITE_
// prefix and are baked in at build time, so never put secrets there.
export default {
  server: {
    // Signs the session cookie. Generate one: `openssl rand -base64 32`.
    SESSION_SECRET: v.pipe(v.string(), v.minLength(32)),
    // Where the SQLite file lives. In Docker this sits on a volume.
    DATABASE_PATH: v.optional(v.string(), './data/shipboard.db'),
    // The public address, used for invite links and the origin check.
    APP_URL: v.optional(v.pipe(v.string(), v.url()), 'http://localhost:3000'),
  },
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), 'Shipboard'),
  },
};
