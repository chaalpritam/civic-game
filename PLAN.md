# CIVIC — Product Plan

The original brief CIVIC was built from, the development roadmap, and progress against it. For setup and an overview of the code, see [README.md](README.md).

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

## 12. Progress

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
