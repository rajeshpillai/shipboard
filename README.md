# Shipboard, Episode 6: drag and drop, live updates, filters

This is the app as it stands at the end of Episode 6. Drag cards and columns (or use "Move to"), see teammates' changes live (`liveQuery`), moves show at once and are confirmed by the server, two people editing one card can't overwrite each other, and search and filters live in the URL.

```bash
npm install
cp .env.example .env        # put a secret in SESSION_SECRET: openssl rand -base64 32
npm run seed
npm run dev                 # open the board in two browsers
```

The finished app is in `../../app`. Built with Solid 2 in start mode (`@solidjs/vite-plugin`), not SolidStart.
