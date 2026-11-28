import * as v from 'valibot';

// The typed env schema. `server` vars are read from process.env when the
// server boots (never baked into the bundle); `client` vars need the VITE_
// prefix and are baked in at build time, so never put secrets there.
export default {
  server: {
    // Where the SQLite file lives. In Docker this sits on a volume.
    DATABASE_PATH: v.optional(v.string(), './data/shipboard.db'),
  },
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), 'Shipboard'),
  },
};
