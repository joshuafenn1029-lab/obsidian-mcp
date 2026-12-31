# Dead Man's Draw

A gritty, illustrated Western quick-draw game for phones. Hold the iron, wait for the signal, draw, aim, let go.

It runs in the browser, installs to the home screen, plays offline, and keeps your progress on your phone. No accounts, no ads, nothing to buy.

## Play it on a phone

1. Open **https://joshuafenn1029-lab.github.io/dead-mans-draw/** in Safari (iPhone) or Chrome (Android).
2. **iPhone:** tap Share, then **Add to Home Screen**. **Android:** choose **Install app** or **Add to Home screen**.
3. Start it from the new icon and turn the phone sideways. It works with rotation lock on: the game turns itself.

Add the icon before you play for long: on an iPhone, progress made in Safari does not follow you to the icon by itself. If you already have some, copy the save code in Settings and paste it into the installed game.

## Work on it

Needs Node 22.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # rules, people, saving
npm run typecheck
npm run e2e          # plays the game in a browser with an emulated thumb
npm run build        # writes the finished site to docs/
```

Useful addresses while developing:

- `/index.html` the real game
- `/index.html?duel&env=town&time=dusk&level=8&boss=widow` straight into a duel
- `/lab/*.html` figures, clothes, revolvers, places, effects and sounds on their own

| Read | For |
|---|---|
| `ARCHITECTURE.md` | how it is built and why |
| `design/GAME_DESIGN.md` | the rules and the numbers |
| `design/ART_BIBLE.md` | how it looks |
| `UPDATE_1.md` | what the first version leaves out, and what comes next |
| `ROADMAP.md`, `KNOWN_ISSUES.md`, `DEVELOPMENT_LOG.md` | where it stands |
| `ASSET_MANIFEST.md` | what is made from what |
| `CLAUDE.md` | who may change what |

## Publish it

`docs/` holds a finished build with relative paths. GitHub serves it without building anything:

1. This repository has a Pages site of its own, so it never gets in the way of another game.
2. Here: **Settings → Pages → Deploy from a branch → `main`, folder `/docs` → Save**. Once.
3. From then on, `npm run build`, commit, push. Everybody gets the new version the next time they open the game online, and keeps their progress.

## Rights

Code, art, sound, music and words are original to this project. The fonts Sancreek, Arbutus Slab and La Belle Aurore are used under the SIL Open Font License.
