# CIVIC — Build a Playable 3D Open-World Game

## Product Definition

CIVIC is a browser-based 3D open-world multiplayer civic simulation game.

It is NOT a dashboard, productivity application, civic portal, gamified website, or collection of XP cards.

The primary product is an actual playable 3D game that runs directly in desktop and mobile browsers.

The gameplay experience should take inspiration from GTA's open-world exploration, third-person character controls, Counter-Strike's responsive game feel and multiplayer sessions, and city simulation games.

CIVIC has its own identity: players explore a living city and complete positive civic activities that improve the virtual environment.

## 1. Core Gameplay

When a player opens CIVIC:

1. The game loads into a 3D city environment.
2. The player controls a third-person character.
3. The player can walk, run, explore streets and interact with objects.
4. The city contains buildings, roads, sidewalks, parks, trees, shops, vehicles and NPC pedestrians.
5. Missions are represented as actual locations and interactive objects in the world.
6. Players approach an objective and press E to interact.
7. The player completes the activity through gameplay.
8. The game awards XP and updates the world.
9. Players can encounter and collaborate with other players.

The player should feel like they are playing a real video game, not using a website.

## 2. Desktop Controls

Implement proper PC game controls:

- WASD: Movement.
- Mouse: Camera rotation.
- Shift: Sprint.
- Space: Jump.
- E: Interact.
- Escape: Pause/settings.
- Tab: Game map.
- Mouse pointer: Unlock when menus are open.

Include a third-person camera that follows the character smoothly.

Implement collision detection, gravity, ground detection, slopes, jumping and character animations.

## 3. Game World

Create a detailed, explorable 3D city inspired by Chennai, India.

The initial map should be a small but polished neighbourhood rather than an entire city.

Include:

- Indian urban streets.
- Footpaths and pedestrian crossings.
- Shops and residential buildings.
- Parks and playgrounds.
- Trees and streetlights.
- Waste bins and recycling points.
- Roads and moving vehicles.
- Pedestrian NPCs.
- Community spaces.

The environment must feel like a living game world.

Use a stylized, optimized art direction rather than attempting photorealistic graphics immediately.

## 4. Mission Gameplay

Missions must exist inside the game world.

Examples:

- Find litter around a street and place it in the appropriate bin.
- Segregate waste by collecting and sorting objects.
- Plant trees in designated locations.
- Help NPC pedestrians cross safely.
- Restore damaged public spaces through collaborative challenges.
- Identify blocked footpaths.
- Participate in neighbourhood cleanup events.

Each mission should have:
- A physical location.
- An objective marker.
- An interaction system.
- A gameplay activity.
- Completion feedback.
- XP rewards.
- World-state changes.

Do not represent the main gameplay as a list of mission cards.

## 5. Character System

Create:
- Third-person player character.
- Walking animation.
- Running animation.
- Jumping animation.
- Idle animation.
- Interaction animation.
- Character customization as a later feature.

## 6. Multiplayer

Design the architecture to support multiple players sharing a world.

Eventually support:
- Seeing other players.
- Multiplayer community missions.
- Team challenges.
- Shared neighbourhood progress.
- Player presence.

Do not implement an expensive massive multiplayer architecture in the first prototype. Begin with a single-player game, but keep the game architecture multiplayer-ready.

## 7. World Progression

The virtual environment changes based on player actions.

Examples:
- Cleaning a street removes litter.
- Planting a tree adds a growing tree.
- Repairing a footpath improves its appearance.
- Completing park missions upgrades the park.
- Community challenges improve the neighbourhood.

Progress must be visible in the actual 3D environment.

## 8. UI Design

The game must have a minimal in-game HUD, not a dashboard.

Display only essential information:
- Player XP and level.
- Current mission.
- Interaction prompt.
- Health or energy only if gameplay requires it.
- Mini-map.
- Community progress.
- Notifications and mission completion feedback.

Menus should feel like modern video game menus.

The game world should occupy most of the screen.

Do not create:
- Admin-style dashboard as the main experience.
- Large stat cards.
- Mission tables.
- Sidebar-heavy layouts.
- Analytics graphs on the gameplay screen.
- A virtual city represented by static illustrations.

## 9. Technical Architecture

Keep the existing approved stack:

- Next.js + React + TypeScript.
- Tailwind CSS.
- Three.js + React Three Fiber for 3D.
- Rapier for physics.
- Blender-compatible GLTF/GLB assets.
- NestJS backend.
- PostgreSQL using node-postgres (`pg`) and raw SQL.
- Auth.js for authentication.
- Google OAuth and email magic links.
- AWS SES for email.
- S3 for assets and uploads.
- AWS ECS Fargate, RDS, CloudFront and other existing AWS infrastructure.

No Supabase.
No Prisma.
No Drizzle.
No Socket.IO.
No Clerk.
No Firebase Authentication.
No Cognito.
No managed authentication providers.
No ORM.

Use REST APIs initially. Use native WebSockets if multiplayer functionality requires them.

## 10. Development Roadmap

Build in the following order:

### Phase 1 — Playable Prototype
- Load a 3D neighbourhood.
- Create a third-person player.
- Implement WASD movement.
- Implement mouse camera controls.
- Add running and jumping.
- Add collision and physics.
- Add buildings, roads and sidewalks.
- Ensure the game runs smoothly in a desktop browser.

### Phase 2 — Game Interactions
- Add NPC pedestrians.
- Add waste bins and litter objects.
- Add interaction prompts.
- Build the first playable cleanup mission.
- Add mission completion and XP.
- Make the environment change after completion.

### Phase 3 — Game Systems
- Player accounts.
- Saved progress.
- Missions and rewards.
- Levels and achievements.
- City progression.
- Mini-map.

### Phase 4 — Multiplayer
- Player presence.
- Shared world.
- Community challenges.
- Multiplayer missions.

### Phase 5 — Expansion
- Larger city.
- Vehicles.
- Character customization.
- More civic activities.
- Additional neighbourhoods and cities.

## 11. Critical Implementation Instructions

Do not start by building the dashboard.

Start by building a playable 3D game.

The first deliverable must be a browser game where I can open a URL, see a 3D city, control a character using WASD, rotate the camera using the mouse, walk around buildings and interact with at least one object.

Use placeholder 3D assets if necessary. Prioritize actual gameplay over visual polish.

Do not fake gameplay with a static background or a 3D scene that cannot be controlled.

Do not build every feature before the first playable prototype exists.

After the first prototype works, progressively implement the remaining systems.

The primary success criterion is simple: someone should open CIVIC and immediately recognize that they are playing a 3D video game.

---

## Development

Requires Node 22+, pnpm and PostgreSQL 16 (Docker, or a local install).

```bash
pnpm install
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env.local   # then set AUTH_SECRET: openssl rand -base64 32

docker compose up -d   # PostgreSQL on localhost:54329 …
pnpm db:start          # … or, without Docker, a project-local cluster from Homebrew's postgresql@16
pnpm db:migrate        # apply apps/server/migrations/*.sql

pnpm dev          # web on http://localhost:3000, API on http://localhost:4000
pnpm typecheck
pnpm test         # shared rules (progress parsing, achievements, appearance, protocol)
pnpm build
```

The game runs without the API or database too: you play as a guest and progress stays in the browser.

Open the URL in a desktop browser and click **Play**. The game captures the mouse (pointer lock); press Esc to release it. If the browser refuses pointer lock, play continues with drag-to-look.

**First mission:** read the notice board next to you, then find Meena under the light beam by the bins along the footpath. Pick up the litter on Bharathi Street (E, four at a time) and sort each piece: wet waste (food, peels, leaves, shells) in the green bin, dry waste (plastic, paper, cans) in the blue one. Finish to see the street change.

**Accounts:** sign in from the title screen or the pause menu's Profile tab, with an email magic link or (if `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET` are set) Google. Email is stubbed locally: links are written to `apps/web/.local/outbox.jsonl`, printed in the web server log and listed at **http://localhost:3000/dev/outbox**. Set `EMAIL_TRANSPORT=ses`, `EMAIL_FROM` and `AWS_REGION` to send through AWS SES (the production default). Guest progress moves to your account when you first sign in.

**Multiplayer:** players share a room per map area (one zoom-16 tile, about 600 m across) over a native WebSocket (`/api/v1/ws?area=<tile x>-<tile y>`, proxied to the API like REST), and move to the next area's room as they walk into it. Only the area's tile id is sent, and positions are that area's local metres. Open a second browser window at the same place, or run bots, to see other players:

```bash
pnpm --filter @civic/server bots                          # 3 simulated guests strolling round T. Nagar's park beds
pnpm --filter @civic/server bots -- 2 --plant             # bots that help plant the park beds
pnpm --filter @civic/server bots -- 3 --sort              # bots that contribute to the community challenge
pnpm --filter @civic/server bots -- 3 --area=32745-21791  # another (already cached) area: Covent Garden
pnpm --filter @civic/server world:reset                   # undo every area's shared world (dev only), then restart the API
```

Talk to Kavya in the park to join the planting drive: press E at a bed to plant (E again or walk away to stop); it goes faster with up to three people at one bed. Sorting waste on Bharathi Street counts toward the community challenge, capped per player so it takes several people; when it is reached, festival lights go up for everyone.

**Eri Karai:** walk east past the gateway arches on Nehru Street, or take the 21G from the shelter on Gandhi Road by the park (E at a bus stop rides to the other neighbourhood). At the market, Selvi asks you to clear the footpaths: E at each crate, rubble pile, scooter or handcart. By the lake, residents wait at the zebra crossings: E to offer help, then walk slowly over the crossing and they follow. Autos and cars stop for you both.

**Your character and bicycle:** pause (Esc) and open **Character** to choose build, height, clothes, colours, skin tone, hair and facial hair. The camera comes in close so you can see each change, and other players see it too. Take a bicycle from a cycle stand (by the park, the market and the lake) with E. W/S pedal and brake, A/D steer, Shift pedals harder, and E gets off and parks it where you are.

**Development aids** (dev server only), from the browser console:

```js
__civic.debug.teleport = { x: 10, z: 19 } // move the player (Eri Karai Lake: { x: 150, z: 18.5 })
__civic.camera.yaw = 0                    // aim the camera
__civic.player.position                   // read state
```

### Layout

```
apps/web/                  Next.js app (the game client)
  src/app/                 Page shell (loads the game client-side only), sign-in
                           pages, Auth.js route, dev outbox
  src/auth.ts              Auth.js: PostgreSQL adapter, database sessions,
                           magic link and Google providers
  src/lib/                 node-postgres pool, email (SES or local outbox)
  src/game/
    Game.tsx, Scene.tsx    Canvas, physics world, scene graph
    core/                  UI store (zustand), progression store (XP, missions,
                           world flags, stats, achievements), saving (guest and
                           account), API client, per-frame runtime state,
                           interactables, pointer lock
    world/layout.ts        Deterministic, seeded city data (no Three.js): shared by
                           renderer, colliders, map and, later, the server
    world/*.tsx            Streets, buildings, props, park, temple, notice board,
                           litter, sorting stations, street grime and clean-up rewards
    missions/              Mission data, state and rules: cleanup, planting,
                           community challenge, footpaths, crossings, bicycles
                           and bus travel
    net/                   WebSocket client, presence and shared-world stores,
                           snapshot interpolation, remote players
    npc/                   Pedestrian navigation graph and crowd, mission givers,
                           elderly residents who follow you across the road
    player/                Kinematic character controller, camera, appearance,
                           bicycle; CharacterModel draws every character
    player/character/      Looks and procedural poses (renderer-independent),
                           the sculpted HumanModel and its head, cached parts
    traffic/               Lane loops round city blocks and the autos and cars
                           that drive them
    ui/                    Title screen, HUD, mini-map, pause menu (profile,
                           wardrobe, settings), map and neighbourhood progress,
                           input handling
apps/server/               NestJS API (REST under /v1; WebSockets come in Phase 4)
  migrations/              Raw SQL migrations, applied in order by scripts/migrate.mjs
  src/db/                  node-postgres pool (Db: query, one, transaction)
  src/auth/                SessionGuard: validates the Auth.js session cookie
                           against the shared sessions table
  src/players/, progress/ GET /v1/me, GET|PUT /v1/progress
  src/realtime/            WebSocket gateway (/v1/ws?area=), a room per map
                           area (presence, 10 Hz snapshots) and each area's
                           shared world (park planting, community challenge)
  scripts/                 migrate, bots, world:reset
packages/shared/           Rules and types used by both apps: cities, map
                           areas and OpenStreetMap conversion, missions
                           generated from real places, levels, progress
                           snapshots and validation, character appearance,
                           achievements, API shapes, the multiplayer protocol
                           and shared-world definitions
```

**How saving works.** The browser calls the API same-origin through a Next rewrite (`/api/v1/*` → `API_URL/v1/*`), so the Auth.js session cookie goes along and NestJS checks it against the `sessions` table. Progress is one JSON snapshot per player (`player_progress.data`), validated by the shared `parseProgress` on both sides. Each save names the version it was based on; a stale save gets 409 and the game loads the newer one. The server re-derives achievements from the snapshot and stores unlocks in `player_achievements`. There is no ORM: queries are hand-written SQL.

**How multiplayer works.** Plain WebSockets (the `ws` library behind NestJS's WsAdapter; no Socket.IO) carry JSON `{ event, data }` messages defined in `packages/shared/src/protocol.ts`. The handshake must come from the web origin, and the Auth.js cookie identifies signed-in players; anyone else joins as a guest. Display names never include email addresses.

- **Presence.** Clients send their position, facing, speed and action at 10 Hz when it changes. The server validates and clamps every message, rate-limits each connection and broadcasts compact snapshots at 10 Hz. Clients draw other players 150 ms in the past, blending the snapshots either side.
- **The shared world is server-authoritative.** Clients only state intentions ("plant this bed", "I sorted an item"). The server checks the player is standing at the bed, advances planting faster with each helper, and counts challenge contributions within a per-player cap. It then broadcasts the result and stores it in `world_trees`, `community_challenges` and `challenge_contributions`.

One API process hosts the neighbourhood's room in memory, up to 50 players. To scale out, run one room per neighbourhood with sticky routing; nothing in the protocol assumes a single server.

**How the city grows.** A city (`packages/shared/src/neighbourhoods.ts`) is one continuous map that everyone in it shares; neighbourhoods are districts of it, each with its own places, goals and missions. Chennai has two: Thiru Nagar (the original 3×3 blocks) and Eri Karai to the east (a lake, a morning market and a bus stand), joined by gateway arches and route 21G. The layout is seeded per neighbourhood, so adding Eri Karai left every Thiru Nagar building, tree and lamp exactly where it was. To add a neighbourhood: register it with its x range and places, give `layout.ts` its blocks and streets, and add a bus stop. Another city is another entry in `CITIES` with its own world room.

**Characters and vehicles.** Characters are sculpted humans built in code: jointed limbs with elbows and knees, a shaped torso, and a face with eyes, brows, nose, lips and ears. Their walking, running, riding and reaching come from a procedural pose (`player/character/pose.ts`) that doesn't depend on how the body is drawn. Every character renders through `CharacterModel`, so a rigged GLTF model can replace `HumanModel` later with no change to the wardrobe, saving or multiplayer. An appearance is a build, a height, a clothing style (shirt and trousers, veshti or saree), a hair style, facial hair and indexes into fixed palettes, so a client can't send arbitrary values. It is saved with progress and validated again by the server, which shares it with the room. Bicycles come from cycle stands and stay where you leave them. Riding is a separate mode of the same kinematic controller, and other players see you riding. Ambient traffic is kinematic and local to each client. It brakes for anyone in the lane ahead: you, pedestrians, and residents you are helping across.

**How real-world maps work** (see the roadmap below). The world is cut into zoom-16 Web Mercator map tiles, about 600 m across near the equator and narrower further north (about 380 m in London). Each tile is one playable area. The API fetches an area's roads, buildings, parks, water and points of interest from OpenStreetMap through the Overpass API. It converts them with the shared `convertOverpass` into metres from the area's corner and caches the result in `map_areas`. Building heights come from `height` or `building:levels` tags; untagged buildings get a typical height for their type, the same every time. Areas are served at `GET /v1/map/areas/:z/:x/:y`. The client works out the tile for a place itself, so a player's exact location never leaves their device; the server only ever sees the ~600 m area. Public Overpass instances are slow and often busy, so `OVERPASS_URL` takes a list of mirrors to try in order. Incomplete or malformed answers are never cached. In the game, `real/` turns an area into a few merged meshes (roads, footpaths, parks, walls, roofs) and one triangle-mesh collider, and the shared `fillStreets` fills empty street frontage with generated buildings so sparsely mapped cities still look built up. Place search goes through `GET /v1/places/search?q=` to Nominatim, OpenStreetMap's geocoder (`NOMINATIM_URL`): at most one request a second, cached for a week, and only the typed text is sent. "Use my location" reads the browser's position at neighbourhood accuracy and keeps it on the device; the address bar and saved settings never hold it. When public Overpass servers are at capacity, the game keeps retrying for about a minute and tells the player. Warm the cache ahead of players with `pnpm --filter @civic/server map:fetch -- chennai --radius 1` (or `-- --all`). Map data is © OpenStreetMap contributors under the Open Database Licence, and the game must show that attribution wherever it draws map data.

Known limit: challenge contributions are reported by the client. The per-player cap, the rate limit and the Origin check keep it fair among ordinary players, but not against someone scripting many accounts.

### Status

- [x] **Phase 1: Playable prototype.** Thiru Nagar neighbourhood (3×3 blocks, park, temple, shops, parked autos), third-person character with procedural idle/walk/run/jump/interact animation, WASD, mouse look, sprint, jump with coyote time, Rapier kinematic character controller (gravity, curbs/steps, slopes, collisions), camera collision, pause and settings menu, Tab map, one interactable (the notice board).
- [x] **Phase 2: Game interactions.** 18 pedestrians walking the footpaths and zebra crossings (keeping left, yielding to the player); litter, wet/dry sorting stations and a garbage heap; the first mission, *Clean up Bharathi Street*, given by Meena, with pickup, sorting and wrong-bin feedback; XP, levels, toasts and banners; a mission tracker and map markers; a ground ring under the targeted object. The street visibly changes: stains fade as you sort, then the heap goes and bunting, marigold planters and a kolam appear. Progress is in memory until Phase 3 adds accounts and saving.
- [x] **Phase 3: Game systems.** PostgreSQL schema with raw SQL migrations; NestJS API; Auth.js accounts (email magic links through SES, stubbed to a local outbox in development, and optional Google); guest play with saves in the browser that move to the account on sign-in; account saves with optimistic concurrency; stats and seven achievements, checked again by the server; a profile tab; a mini-map; neighbourhood goals and totals from every player on the map.
- [x] **Phase 4: Multiplayer.** Live presence over native WebSockets: other players with name tags, interpolated movement, an online count, arrival toasts, and dots on the map and mini-map. A shared, server-authoritative neighbourhood. A multiplayer mission, *Green Thiru Nagar Park*, given by Kavya: plant saplings together (faster with friends), and they grow into trees everyone sees. A community challenge, *Swachh Thiru Nagar*, where everyone's sorting counts toward one goal and festival lights go up when it is reached. Three new achievements, and dev scripts for bots and resetting the world.
- [x] **Phase 5: Expansion.** A larger city: Chennai grows east into a second neighbourhood, Eri Karai, with Eri Karai Lake, a 12-stall morning market, gateway arches and a "Welcome to" banner as you cross. Character customisation in a wardrobe tab, seen by other players. Bicycles from cycle stands, ridden with their own handling, plus autos and cars that circle the market and lake and stop for people. Two new civic activities: *Clear the footpaths*, given by Selvi the flower seller, and *Help people cross safely*, walking elderly residents over the zebra crossings. Bus travel between neighbourhoods, per-neighbourhood goals on the map, and four new achievements (Pedal Power, Clear Path, Crossing Guardian, Two Neighbourhoods).

**Real-world places** (play anywhere, on real OpenStreetMap streets):

- [x] **Phase 1: Map data.** Map tiles and a local metre projection; the map area format; OpenStreetMap conversion (roads, building heights, parks and water, points of interest); a Postgres cache and `GET /v1/map/areas/:z/:x/:y` with mirror fallback; a list of 16 cities; a cache warm-up script.
- [x] **Phase 2: The real world in 3D.** Open a real place with `?place=<city>` (e.g. `?place=chennai`, `?place=london`) or `?at=<lat>,<lon>` until the picker arrives. Its real roads with footpaths, parks, water, buildings (heights from the map, windows per floor) and mapped benches, bins, bus stops, signals and zebra crossings are built from map data, with collisions, street names in the HUD, the mini-map and full map, and OpenStreetMap credit. Where OpenStreetMap is missing buildings (much of Chennai), generated buildings fill the empty street frontage. Real places were single-player and mission-free until Phase 4.
- [x] **Phase 3: Choosing a place.** A place picker on the title screen (opening by itself on a first visit) and in the pause menu: use my location, search for any neighbourhood, street or landmark, or one of 16 cities (the story city was an option until Phase 4). The last city or searched place is remembered on the device; a device location never is. `?place=` and `?at=` links still work.
- [x] **Phase 4: Missions from real features.** Every place gets its own missions, generated from its map data near where you start: *Clean up* the nearest named street (12 pieces of litter, two sorting stations facing the road, Meena by the bins), *Clear the footpaths* of another street (8 obstructions within sight of Selvi's stall), and *Help people cross safely* at its mapped zebra crossings (painted where they aren't mapped), with each elder heading for a real shop or place nearby. Missions are saved per area, so every place can be done once; the explorer and Two Neighbourhoods achievements count real streets and areas. The hand-built Thiru Nagar and Eri Karai, their traffic, walkers, buses and cycle stands are retired; the game opens in T. Nagar until you choose somewhere else. Planting, which is shared, returns in Phase 5.
- [x] **Phase 5: Multiplayer by area.** A room per map area: you join the room of the area you stand in and move to the next one's as you walk over its edge, seeing everyone there (in 3D, on the maps, in the presence pill). Positions travel as each area's local metres and rooms are named by tile, so the server never needs anyone's location. Every place with a park gets Kavya's planting drive: beds dug in its biggest park, planted together (faster with friends) and growing into trees everyone in the area sees; the server works out the same beds from its cached map data to check planters really are at one. Each area has its own community challenge, lighting festival lights across its clean-up street. Neighbouring areas load as you walk toward them, with their streets, buildings, names and map, and the invisible walls open as they arrive.
