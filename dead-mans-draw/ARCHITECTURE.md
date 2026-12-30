# Architecture

Why Dead Man's Draw is built the way it is, and where everything goes. Update this file in the same commit as any change to a boundary.

## 1. What Chess Quest taught us

Chess Quest lives on the branch `claude/lucid-ride-anqvvs` of the `obsidian-mcp` repository. It was read, never touched.

| Finding | What we do with it |
|---|---|
| Expo 58 / React Native Web, exported to one 4 MB script. Everything on screen is a UI component or an SVG. | Right for lessons and menus, wrong for a 60 fps action game. We do not reuse the framework. |
| Published by GitHub Pages with "Deploy from a branch", folder `/docs`, holding a finished build with relative paths. No build runs on GitHub. | Same workflow. `npm run build` writes a finished site to `docs/`. |
| **A repository has one Pages source, and Chess Quest is using it.** | Dead Man's Draw needs its own repository to go live without taking Chess Quest down. This folder is self-contained so it can be lifted out whole. |
| Service worker: page from the network first, everything else from a versioned cache, byte ranges answered for Safari's audio. | Reused in spirit, with two changes: a small core is installed first and the art follows in the background, so one failed picture cannot block installing. |
| Progress made in Safari does not follow the player to the home-screen icon. | The game can export and import a save as text, and says so before you have much to lose. |
| **Both games are served from the same origin** (`joshuafenn1029-lab.github.io`), so they share storage. | Every key and cache starts with `dmd`. `localStorage.clear()` and deleting caches we do not own are forbidden. |
| A damaged save is repaired field by field and the original kept aside. Writes wait until the save has been read. | Same rules, stricter tests. |
| All sounds synthesised by a script, no samples. Unlocking audio on the first gesture. | Same approach, larger instrument set. |
| Files marked `CONTRACT`, one owner per path, only the lead commits. 100 agents worked in one tree without a collision. | Copied as it stands. |
| Portrait only; `orientation` in the manifest. iOS ignores that field. | We turn the game ourselves when the phone is upright. |

## 2. Stack

| | Choice | Why |
|---|---|---|
| Rendering | PixiJS 8, WebGL | Hundreds of moving sprites, bendable cloth, additive light and full-screen effects at 60 fps on a phone. Canvas 2D or DOM would not hold that. |
| Screens | Preact 11 | Sixteen-plus screens of text, lists and buttons are what the DOM is good at. 5 KB. |
| Language | TypeScript, strict | Ten people building against each other's contracts. |
| Build | Vite 8 | Relative-path static site, no server. |
| Tests | Vitest, and Playwright with emulated touch | Rules are tested without a screen; the thumb is tested on one. |
| Art | Our own Canvas 2D toolkit (`src/art/pen.ts`) | One hand draws everything. Characters are painted on the device from modular parts; places are painted once at build time and shipped as WebP. |
| Sound | Synthesised by Node scripts, shipped as MP3 | No licences, no missing assets, every loop seamless. |

No accounts, no server, no analytics, no ads.

## 3. The shape of it

```
          src/ui  (Preact screens, HUD)
             |  calls            ^ reads stores
          src/app (router, flow, backdrop) ---------> src/systems (save, economy, registry, modes)
             |                                              |
          src/duel (scene, director, sights)          src/enemies (people, brains)
        /     |        |        |       \                   |
 src/combat  src/rig  src/character  src/world  src/fx  src/audio
   (rules)  (bones)     (figures)    (places)  (effects)  (ears)
        \_____|________________________|
                     src/core, src/types, src/art, src/content
```

- **Pure:** `core`, `types`, `content`, `combat`, `rig`, `enemies`, `systems`. No DOM, no Pixi, no `Math.random`, no `Date.now` except in `systems` through its injected clock. They run in Node and are tested there.
- **Presentation:** `stage`, `character`, `world`, `fx`, `audio`, `duel`, `challenge`, `ui`, `app`.
- Rules never import presentation. Presentation never decides a rule.

### Time

`stage` owns the only clock. It hands `dt` to the scene; the duel scene multiplies it by `director.timeScale` and gives the result to the simulation, the effects and the cloth. Slow motion is therefore real: the enemy slows down too. The simulation runs in fixed steps of 1/120 s and is deterministic.

### Bodies and bullets

One skeleton (`src/rig/skeleton.ts`) serves everyone. The simulation steps the animators, takes hit shapes from the animated pose (`src/rig/hit.ts`), and tests the bullet against them. What you see is what you hit, for every body and every outfit, and a kneeling man is hit where he kneels. Clothes are drawn by region (trunk, arm, leg, head) into one texture per region and bent with it, so nothing can come loose.

### One exchange

`waiting` (both stand there) → `standoff` (hold the iron; nerve builds; fakes) → signal → `draw` (pull, the sights rise from his boots, aim, let go; he does the same on his own clock) → `aftermath` → next exchange or `over`. A shot is judged when the trigger breaks and delivered when the bullet arrives; the director uses that gap.

### Flow of a duel

`flow.challengeTerritory()` → `systems.frontier()` makes an `Encounter` → route `versus` while the scene is built → `faceOff()` → route `duel` → `onOver(result)` → `systems.settle()` returns a `Settlement` → routes `outcome`, `rewards` → back to the map, or the next `RunStep`.

### Saving

One JSON document under `dmd:save`, mirrored to IndexedDB. Versioned, migrated, repaired. An outlaw's whole profile is stored at first sight, so later versions of the generator can never change somebody the player has met.

## 4. Coordinates

- **World:** one unit is one CSS pixel on a 390 px high screen at camera zoom 1. Ground is y = 0, up is negative. Player at x < 0, enemy at x > 0. A figure is 232 units tall.
- **Character space:** faces right, feet at the origin. The enemy is the same thing mirrored.
- **Game coordinates:** CSS pixels inside `#game`, after our own rotation. Convert pointers with `toGame()`.
- **UI:** `rem`. 1 rem is 16 px on 844x390 and scales with the screen. Use `--safe-left/right/top/bottom`, not `env()`.

## 5. Risks

| Risk | Answer |
|---|---|
| Nobody here owns an iPhone. Safari's audio, storage and touch behaviour are only known from documentation. | Keep to well-supported features, test in Chromium's phone emulation and in WebKit where we can get it, say plainly what has not been tried, and make the first phone test easy. |
| Hand-drawn quality from code. | One toolkit, an art bible, a lab page for every kind of art, and somebody looking at the pictures before they count as done. |
| Touch aiming that frustrates. | Sights move relative to the thumb, so it never covers the target; sensitivity, assist and a separate trigger are settings; a bot plays thousands of duels to keep the numbers fair. |
| Memory on phones. | One place and two people at a time; textures freed on leaving; the render scale drops by itself when frames run long. |
| Clock running while the player is not there. | Leaving the app pauses and restarts the exchange. |
| Ten people, one tree. | Contracts, one owner per path, the lead integrates and commits. |
