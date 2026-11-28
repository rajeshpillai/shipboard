# Shipboard, Episode 2: SQLite and Drizzle

This is the app as it stands at the end of Episode 2. The board now comes from a SQLite database through Drizzle. Migration `0000_boards` creates workspaces, boards, columns, cards and labels. The board loads in a fixed number of queries, however many cards it has.

```bash
npm install
npm run seed                # one workspace with one board
npm run dev                 # http://localhost:3000/workspaces
```

The finished app is in `../../app`. Built with Solid 2 in start mode (`@solidjs/vite-plugin`), not SolidStart.
