# Shipboard, Episode 5: teams and roles

This is the app as it stands at the end of Episode 5. Workspaces with invite links and roles (owner, member, viewer), checked in every server function (migration `0002_teams`). Cards get an assignee and comments; viewers see the board read-only.

```bash
npm install
cp .env.example .env        # put a secret in SESSION_SECRET: openssl rand -base64 32
npm run seed                # asha (owner), bilal and chen (members), divya (viewer); password shipboard-demo
npm run dev
```

The finished app is in `../../app`. Built with Solid 2 in start mode (`@solidjs/vite-plugin`), not SolidStart.
