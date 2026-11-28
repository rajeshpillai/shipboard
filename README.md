# Shipboard, Episode 3: forms that write

This is the app as it stands at the end of Episode 3. Create boards from a template, add, edit and delete cards, edit columns (name, colour, done, WIP limit), delete a column (choosing where its cards go), and labels. Validation runs on the server; forms show errors and a busy state.

```bash
npm install
npm run seed
npm run dev                 # http://localhost:3000/workspaces
```

The finished app is in `../../app`. Built with Solid 2 in start mode (`@solidjs/vite-plugin`), not SolidStart.
