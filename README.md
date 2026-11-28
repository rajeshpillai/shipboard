# Shipboard, Episode 4: accounts

This is the app as it stands at the end of Episode 4. Sign up, log in and log out. Passwords are hashed with argon2id, sessions live in the database (migration `0001_accounts`), and every page and server function needs a login. Repeated wrong passwords are slowed down.

```bash
npm install
cp .env.example .env        # put a secret in SESSION_SECRET: openssl rand -base64 32
npm run seed                # log in as asha@example.com / shipboard-demo
npm run dev
```

The finished app is in `../../app`. Built with Solid 2 in start mode (`@solidjs/vite-plugin`), not SolidStart.
