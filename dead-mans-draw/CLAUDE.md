# Dead Man's Draw

A gritty, illustrated 2D Western quick-draw game for phones, played in landscape. TypeScript strict, PixiJS 8, Preact 11, Vite 8.
Read `ARCHITECTURE.md` first, then `design/GAME_DESIGN.md`, then `design/ART_BIBLE.md` if you draw anything.

The repository around this folder holds other projects (`server.py`, Chess Quest on another branch). Never touch anything outside `dead-mans-draw/`.

## Ownership (strict)

Write only to files you own. Read anything. If you need a change elsewhere, tell the lead exactly what, and carry on around it.

| Path | Only writer |
|---|---|
| `package.json`, lockfile, configs, `index.html`, `public/manifest.webmanifest`, `*.md`, `design/**`, `docs/**`, `src/main.ts`, `src/core/**`, `src/types/**`, `src/art/**`, `src/app/**`, `src/stage/**`, `src/pwa/**`, `src/duel/{scene,hud}.ts`, `src/rig/{skeleton,hit}.ts`, `src/content/{items,world}.ts`, `tools/{server,shot,build-site}.mjs` | 1 Lead architect |
| `src/combat/**`, `src/challenge/**`, `src/duel/sights.ts`, `src/content/weapons.ts`, `src/character/guns.ts`, `tools/balance.mjs`, `lab/guns.*`, `lab/challenge.*`, `tests/unit/{duel,combat,balance,challenge,support}*` | 2 Combat engineer |
| `src/systems/**`, `src/content/{upgrades,achievements,milestones,contracts,boons,modes}.ts`, `tests/unit/systems*` | 3 Game systems engineer |
| `src/enemies/**`, `lab/enemies.*`, `tests/unit/enemies*` | 4 Enemy AI engineer |
| `src/character/**` except `guns.ts`, `lab/character.*`, `lab/wardrobe.*`, `tests/unit/character*` | 5 Character systems engineer |
| `src/world/**`, `art/**`, `tools/bake-art.mjs`, `public/art/**`, `public/icons/**`, `lab/env.*` | 6 Environment and art direction |
| `src/ui/**`, `public/ui/**`, `lab/ui.*` | 7 UI/UX engineer |
| `src/rig/**` except skeleton and hit, `src/fx/**`, `src/duel/director.ts`, `lab/rig.*`, `lab/fx.*`, `tests/unit/{rig,fx}*` | 8 Animation engineer |
| `src/audio/**`, `src/duel/sound.ts`, `tools/sound/**`, `public/audio/**`, `lab/audio.*`, `tests/unit/audio*` | 9 Audio engineer |
| `tests/e2e/**`, `tests/unit/integration*`, `tools/perf.mjs` | 10 QA and performance |

- A file whose first line says `CONTRACT` is what others build against. Its owner may change everything behind the exported names and types, never the names and types themselves. You may add exports.
- Several people work in this tree at once. Never run `git checkout`, `restore`, `stash`, `reset`, `clean`, `add` or `commit`. The lead commits.
- Never install packages. Ask the lead.
- Scratch files go to `.shots/` (ignored) or your scratch directory, never elsewhere in the tree.
- Someone else's half-finished file may fail to compile for a minute. Judge your own files: `npx tsc --noEmit | grep -E "^(src/yours|lab/yours)"`.

## Commands

```bash
npx tsc --noEmit
npx vitest run tests/unit/duel.test.ts      # one file; `npm test` runs all
node tools/shot.mjs "lab/rig.html" .shots/rig.png --w 1200 --h 420     # photograph a page, then look at the picture
node tools/shot.mjs "index.html?duel&manual=1&seed=3&env=town&time=dusk&level=8&boss=widow" .shots/a.png --eval "__dmd.step(1.2)"
node tests/e2e/touch-duel.mjs               # a real thumb plays a duel, upright and sideways
```

A dev server is already running on port 5173 for everybody; the tools find it. Do not start another or stop it. The machine has four cores: run one browser at a time and let the tools close it.

## Working rules

- Look at what you draw. A picture you have not opened is not finished. Make a lab page for your work and photograph it at phone size (844x390) as well as large.
- Seeded randomness only (`Rng`) wherever a result matters or is tested.
- Safari on iOS is the target. No `ctx.filter`, no `OffscreenCanvas` without a fallback, no hover, no WebP or MP3 alternatives needed (both are fine), no `requestIdleCallback` without a fallback.
- Every storage key and cache name starts with `dmd`. Another game lives on the same origin: never clear storage.
- Everything is original: no names, characters, lines, art or music from existing games, films or books, and no real brand names for guns, hats or drinks.
- Words: plain, dry, period-flavoured, short. Sentence case. No exclamation marks except on "Draw!". Buttons say what happens.
- Comments explain why, briefly. No decoration, no dead code, no TODOs left behind: finish it or report it.
