import * as v from 'valibot';

// The typed env schema. `client` vars need the VITE_ prefix and are baked
// into the browser bundle at build time, so never put secrets there.
export default {
  server: {},
  client: {
    VITE_APP_NAME: v.optional(v.pipe(v.string(), v.minLength(1)), 'Shipboard'),
  },
};
