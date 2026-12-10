# CIVIC

CIVIC is a 3D open-world game that runs in the browser. You walk the real streets of any place on Earth and do civic work there: clean up litter, clear blocked footpaths, help people cross the road, and plant trees with other players. Each job you finish changes the world. The street gets cleaner, trees grow, and festival lights go up for everyone in the area.

The streets, buildings, parks and crossings come from [OpenStreetMap](https://www.openstreetmap.org/). Missions are generated from each place's real map data, so every neighbourhood has its own.

> The original product brief, roadmap and build history are in [PLAN.md](PLAN.md).

## What you can do

- **Explore any place.** Pick one of 16 cities, search for a neighbourhood, street or landmark, or use your location. The game opens in T. Nagar, Chennai, until you choose somewhere else. Neighbouring areas load as you walk toward them.
- **Clean up a street.** Meena asks you to pick up litter on the nearest named street and sort it: wet waste in the green bin, dry waste in the blue one.
- **Clear the footpaths.** Selvi, the flower seller, points out crates, rubble, scooters and handcarts blocking another street.
- **Help people cross safely.** Elderly residents wait at real zebra crossings. Walk them over to the shop or place they're heading for.
- **Plant a park together.** Kavya runs a planting drive in the area's biggest park. Beds plant faster with friends, and the saplings grow into trees everyone sees.
- **Join a community challenge.** Everyone's waste sorting in an area counts toward one goal. When it's reached, festival lights go up across the street.
- **Level up and customise.** Earn XP, levels and achievements. Change your build, clothes (including veshti and saree), hair and colours in the wardrobe.

### Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around (drag to look if the browser blocks pointer lock) |
| Shift | Sprint |
| Space | Jump |
| E | Interact |
| Tab | Map |
| Esc | Pause: place picker, profile, wardrobe, settings |

## Running it locally

Requirements: Node 22+, [pnpm](https://pnpm.io/) 9, and PostgreSQL 16 (in Docker or installed locally).

```bash
pnpm install
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env.local
# In apps/web/.env.local, set AUTH_SECRET to the output of: openssl rand -base64 32

docker compose up -d   # PostgreSQL on localhost:54329
# or, without Docker, a project-local cluster (e.g. Homebrew postgresql@16):
pnpm db:start

pnpm db:migrate        # apply apps/server/migrations/*.sql
pnpm dev               # game on http://localhost:3000, API on http://localhost:4000
```

Open http://localhost:3000 in a desktop browser and click **Play**.

You can play without the API or database too. You play as a guest and your progress stays in the browser. You do need the API to load real-world map areas, though.

Other commands:

```bash
pnpm typecheck
pnpm test         # unit tests for the shared rules in packages/shared
pnpm build
```

### Accounts and email

You can sign in from the title screen or the pause menu with an email magic link, or with Google if `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` are set. In development, magic-link emails aren't sent. They're written to `apps/web/.local/outbox.jsonl`, printed in the web server's log, and listed at http://localhost:3000/dev/outbox. To send real email through AWS SES, set `EMAIL_TRANSPORT=ses`, `EMAIL_FROM` and `AWS_REGION`. Guest progress moves to your account the first time you sign in.

### Testing multiplayer alone

Open a second browser window at the same place, or add simulated players:

```bash
pnpm --filter @civic/server bots                          # 3 guests strolling round T. Nagar's park beds
pnpm --filter @civic/server bots -- 2 --plant             # bots that help plant the beds
pnpm --filter @civic/server bots -- 3 --sort              # bots that add to the community challenge
pnpm --filter @civic/server bots -- 3 --area=32745-21791  # another area that's already cached (Covent Garden)
pnpm --filter @civic/server world:reset                   # reset every area's shared world (dev only), then restart the API
```

### Map data

Map areas are fetched from public [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API) servers the first time someone visits them, and then cached in PostgreSQL. Public servers can be slow or busy, so `OVERPASS_URL` takes a comma-separated list of mirrors, tried in order. To warm the cache before anyone plays, run this while the API is up:

```bash
pnpm --filter @civic/server map:fetch -- chennai --radius 1   # or: -- --all
```

Place search goes through OpenStreetMap's Nominatim geocoder (`NOMINATIM_URL`), which allows at most one request a second.

### Development aids

With the dev server running, you can control a few things from the browser console:

```js
__civic.debug.teleport = { x: 10, z: 19 } // move the player (metres within the current area)
__civic.camera.yaw = 0                    // aim the camera
__civic.player.position                   // read the player's state
```

## How it's built

A pnpm monorepo, all TypeScript:

| Package | What it is |
| --- | --- |
| `apps/web` | The game client. Next.js, React, [React Three Fiber](https://r3f.docs.pmnd.rs/) (Three.js), [Rapier](https://rapier.rs/) physics, Tailwind, and Auth.js for accounts. |
| `apps/server` | The game API. NestJS, with REST under `/v1` and a native WebSocket for multiplayer. PostgreSQL through `pg` with hand-written SQL and no ORM. |
| `packages/shared` | Rules and types that both sides use: map tiles and OpenStreetMap conversion, mission generation, progress validation, levels, achievements, character appearance, and the multiplayer protocol. |

```
apps/web/src/
  app/              Page shell, sign-in pages, Auth.js route, dev email outbox
  auth.ts           Auth.js: PostgreSQL adapter, database sessions, magic link and Google
  lib/              node-postgres pool, email (SES or local outbox)
  game/
    Game.tsx        Canvas and physics world
    core/           Game state (zustand), progression, saving, API client, interactions
    real/           Real-world areas: loading, neighbours, and meshes and colliders for streets, buildings and props
    missions/       Clean-up, footpaths, crossings, planting and community challenge rules
    world/          In-world objects: litter, sorting stations, obstructions, park beds, festival lights
    npc/            Mission givers and the residents you help across
    player/         Character controller, camera, procedural character model and animation
    net/            WebSocket client, presence, remote players, shared-world state
    ui/             Title screen, HUD, mini-map, full map, pause menu, place picker, wardrobe
apps/server/
  migrations/       Raw SQL migrations, applied in order
  src/auth/         Checks the Auth.js session cookie against the shared sessions table
  src/maps/         Overpass client and the map area cache
  src/places/       Place search (Nominatim)
  src/progress/     Loading and saving player progress
  src/realtime/     WebSocket gateway, one room per map area, server-authoritative shared world
  scripts/          migrate, bots, map:fetch, world:reset
packages/shared/src Shared rules, with tests next to them (*.test.ts)
```

### Key design decisions

- **Real places, kept private.** The world is cut into zoom-16 map tiles, about 600 m across at the equator. Each tile is one playable area. The client works out which tile a place is in, so the server only ever sees the tile and never the player's exact location. Positions travel as metres within the area. "Use my location" stays on the device and is never saved.
- **Missions from map data.** Missions come from the area's map data, worked out by the same shared code on the client and server: the nearest named street, mapped zebra crossings, and the biggest park. The server can then check that a player planting a bed is really standing at one.
- **One room per area.** Players join the room for the area they're standing in, and move to the next area's room as they cross the edge. The server checks and clamps every message, and sends position snapshots 10 times a second. Clients draw other players 150 ms in the past to smooth out movement.
- **The server decides about shared things.** Clients only say what they're trying to do, such as "plant this bed" or "I sorted an item". The server checks it, applies it and broadcasts the result. Planted trees and challenge progress are stored in PostgreSQL.
- **Saves with conflict checks.** Progress is one JSON snapshot per player, checked by the same shared parser on both sides. Each save names the version it was based on. A stale save gets a 409, and the game loads the newer version instead.
- **Characters built in code.** Characters are procedural, sculpted models with procedural animation. Everything goes through `CharacterModel`, so a rigged GLTF model could replace them later. An appearance is a set of indexes into fixed palettes, so players can't send arbitrary values.

**Known limit:** community challenge contributions are reported by the client. A per-player cap, rate limits and an Origin check keep things fair among ordinary players, but they won't stop someone scripting many accounts.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to set up, the code guidelines and how to open a pull request.

## Attribution

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database Licence. The game shows this credit wherever it draws map data.

## License

[MIT](LICENSE). Map data is licensed separately, as described above.
