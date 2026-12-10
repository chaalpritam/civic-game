# Contributing to CIVIC

Thanks for helping out. Bug reports, ideas for new civic activities, fixes and features are all welcome.

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Found a bug?** Open an issue. Say what you did, what you expected and what happened instead. Include the place you were playing (a city, or a `?place=` or `?at=` link) and your browser.
- **Planning something big?** Open an issue first so we can agree on the approach before you put in the work. This applies to new missions, new systems or changes to the protocol or database.
- **Small fixes** (typos, clear bugs, docs) can go straight to a pull request.

[PLAN.md](PLAN.md) explains what CIVIC is meant to be. It's a game first, not a dashboard, so changes should make the 3D world more playable, not add panels and stat cards.

## Setting up

Follow [Running it locally](README.md#running-it-locally) in the README. In short:

```bash
pnpm install
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env.local   # set AUTH_SECRET
docker compose up -d && pnpm db:migrate
pnpm dev
```

## Making a change

1. Fork the repo and create a branch from `master`, e.g. `fix/crossing-elder-stuck` or `feat/park-benches`.
2. Make your change. Keep each pull request to one idea.
3. Check it:
   ```bash
   pnpm typecheck
   pnpm test
   pnpm build
   ```
4. Play it. Most changes are visual or interactive, so open the game and try what you changed. Say in the pull request what you tested, and add a screenshot or short clip for anything visible.
5. Open a pull request against `master`.

## Guidelines

### Code style

- TypeScript everywhere, with strict types. Avoid `any`.
- **Don't run Prettier or other formatters over the code.** The repo has no formatter config. Code is formatted by hand to about 150 columns, and running a formatter rewraps lines you didn't touch. Match the style of the file you're editing, and check `git diff --stat` before you commit.
- Prefer small, readable functions and comments that explain *why*.

### Where code goes

- **Rules used by both the client and the server** belong in `packages/shared`: map conversion, mission generation, progress validation and the protocol. Add tests next to them as `*.test.ts`, run with `node --test`.
- **Rendering and game feel** belong in `apps/web/src/game`. See the folder overview in the [README](README.md#how-its-built).
- **Anything shared between players** (planting, challenges) is decided by the server, in `apps/server/src/realtime`. Clients only send what they intend to do.

### Stack rules

These choices are deliberate. Please don't swap them out in a pull request:

- PostgreSQL through `pg` with hand-written SQL. **No ORM** (no Prisma or Drizzle).
- Plain WebSockets through `ws`. **No Socket.IO.**
- Auth.js for accounts. **No managed auth providers** (Clerk, Firebase Auth, Cognito, Supabase).
- Database changes go in a **new numbered migration** in `apps/server/migrations/` (e.g. `005_something.sql`). Never edit one that has already been released.
- The Next.js version used here has breaking changes from older versions. Check `apps/web/AGENTS.md` and the docs in `node_modules/next/dist/docs/` before relying on how Next.js used to work.

### Privacy and map data

- **A player's exact location must never reach the server.** The server only sees the map tile (about 600 m), and positions travel as metres within that area. Keep it that way.
- Wherever the game draws map data, it must show OpenStreetMap's attribution.
- Be gentle with public Overpass and Nominatim servers. Cache results, and don't add requests that run on every frame or every key press.

### Development tips

- If you rebuild `packages/shared` while `pnpm dev` is running, the game hot-reloads and its state can go stale. The HUD may show level 1 and 0 XP even though your save is fine. Do a full page reload before testing.
- Use `pnpm --filter @civic/server bots` to test multiplayer alone. See the README for options.
- `__civic` in the browser console lets you teleport the player and aim the camera.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/) with a scope naming the part of the game you changed:

```
feat(missions): let elders cross at signalled junctions
fix(ui): keep the mini-map north-up after a teleport
docs: explain the map cache
```

- **Types:** `feat`, `fix`, `refactor`, `docs`, `chore`.
- **Common scopes:** `ui`, `world`, `real`, `missions`, `player`, `npc`, `net`, `core`, `shared`, `server`, `db`.
- Write the summary in plain words, lowercase, with no full stop at the end. Describe what changes for the player where you can.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
