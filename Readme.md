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

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck
pnpm build
```

Open the URL in a desktop browser and click **Play**. The game captures the mouse (pointer lock); press Esc to release it. If the browser refuses pointer lock, play continues with drag-to-look.

**First mission:** read the notice board next to you, then find Meena under the light beam by the bins along the footpath. Pick up the litter on Bharathi Street (E, four at a time) and sort each piece: wet waste (food, peels, leaves, shells) in the green bin, dry waste (plastic, paper, cans) in the blue one. Finish to see the street change.

**Development aids** (dev server only), from the browser console:

```js
__civic.debug.teleport = { x: 10, z: 19 } // move the player
__civic.camera.yaw = 0                    // aim the camera
__civic.player.position                   // read state
```

### Layout

```
apps/web/                  Next.js app (the game client)
  src/app/                 Page shell; loads the game client-side only
  src/game/
    Game.tsx, Scene.tsx    Canvas, physics world, scene graph
    core/                  UI store (zustand), progression store (XP, missions,
                           world flags), per-frame runtime state, interactables,
                           pointer lock
    world/layout.ts        Deterministic, seeded city data (no Three.js): shared by
                           renderer, colliders, map and, later, the server
    world/*.tsx            Streets, buildings, props, park, temple, notice board,
                           litter, sorting stations, street grime and clean-up rewards
    missions/              Mission data, state and rules (cleanup.ts)
    npc/                   Pedestrian navigation graph and crowd, mission givers
    player/                Kinematic character controller, camera, character model
    ui/                    Title screen, HUD, pause menu, map, input handling
```

Planned additions: `apps/server` (NestJS, REST + native WebSockets) and `packages/shared` (types such as `PlayerSnapshot`) when Phases 3 and 4 need them.

### Status

- [x] **Phase 1: Playable prototype.** Thiru Nagar neighbourhood (3×3 blocks, park, temple, shops, parked autos), third-person character with procedural idle/walk/run/jump/interact animation, WASD, mouse look, sprint, jump with coyote time, Rapier kinematic character controller (gravity, curbs/steps, slopes, collisions), camera collision, pause and settings menu, Tab map, one interactable (the notice board).
- [x] **Phase 2: Game interactions.** 18 pedestrians walking the footpaths and zebra crossings (keeping left, yielding to the player); litter, wet/dry sorting stations and a garbage heap; the first mission, *Clean up Bharathi Street*, given by Meena, with pickup, sorting and wrong-bin feedback; XP, levels, toasts and banners; a mission tracker and map markers; a ground ring under the targeted object. The street visibly changes: stains fade as you sort, then the heap goes and bunting, marigold planters and a kolam appear. Progress is in memory until Phase 3 adds accounts and saving.
- [ ] Phase 3: Game systems
- [ ] Phase 4: Multiplayer
- [ ] Phase 5: Expansion
