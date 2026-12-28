# ChessQuest

A Duolingo-meets-RPG chess trainer. Expo SDK 58, React Native 0.88, React 19, TypeScript strict, `chess.js`.

The repo root also holds an unrelated Python project, the Obsidian MCP connector: `server.py`, `requirements.txt` and `README.md`. Never edit, move or delete those three files as part of ChessQuest work.

## File ownership (strict)

Write only to files you own. Reading anything is fine. If you need a change in a file you don't own, report it to the Lead Architect with the exact change you want. Do not make it yourself, even if it is one line and it would unblock you.

| Path | Only writer |
|---|---|
| `package.json`, `package-lock.json`, `App.tsx`, `src/navigation/**` | Lead Architect (the main session) |
| `app.json`, `tsconfig.json`, `CLAUDE.md`, `.claude/**`, `docs/**`, `src/types/**`, `src/theme/**`, `src/rules/**`, `src/data/curriculum.ts`, `src/data/fixtures/**`, `scripts/**` (except the two below) | Lead Architect |
| `src/engine/**`, `src/components/board/**`, `src/dev/board.lab.tsx` | T1 Chess engine and board |
| `src/screens/**`, `src/components/**` except `board/`, `src/dev/ui.lab.tsx` | T2 UI, map and animation |
| `src/coach/**`, `src/audio/**`, `assets/sounds/**`, `scripts/make-sounds.mjs`, `src/dev/cast.lab.tsx` | T3 Cast, sound and haptics |
| `src/progression/**`, `src/boss/**`, `src/dev/boss.lab.tsx` | T4 Progression, boss fights, saving |
| `src/data/lessons/index.ts`, `src/data/lessons/registry.ts`, `scripts/build-lesson-registry.mjs`, `src/__tests__/**`, `jest.config.js` | T5 Integration and tests |
| `src/data/lessons/lesson-XXX.json` | The one `lesson-builder` assigned lesson XXX |

- T1 to T5 have finished. The Lead maintains their files now. The table still decides who writes what whenever an agent is given one of these areas again.
- A content subagent writes exactly one file: its assigned `src/data/lessons/lesson-XXX.json`. It never touches another lesson, the schema, the scripts or the lesson index, and never leaves scratch files in the repo.
- `puzzle-validator` writes nothing. It reports.
- Nobody but the Lead runs `npm install <pkg>`, `npx expo install` or anything else that rewrites `package.json`. If you need a dependency, ask the Lead.
- Several agents share this working tree. Never run `git checkout`, `git restore`, `git stash`, `git reset`, `git clean` or `git commit`. The Lead commits.

## Chess correctness (non-negotiable)

Every FEN and every solution move, in both SAN and UCI, must pass validation through `chess.js`:

```bash
node scripts/validate-lessons.mjs src/data/lessons/lesson-007.json   # one lesson
node scripts/validate-lessons.mjs --all                              # everything
```

- A lesson is finished only when this prints `PASS` for it.
- When a check fails, fix the position. Never weaken the validator, relabel a puzzle's goal, or delete the puzzle to get a pass.
- Never write a FEN, a legal move or "this is mate" from memory. Check it with `chess.js` first.

## Where things are

- `docs/world.md`: story, cast and how the jokes work. `docs/art-direction.md`: how it looks and moves.
- `src/components/scenery/`: the four places, one file each (`undercroft`, `arena`, `library`, `citadel`), put together in `Backdrop.tsx` for screens and in `src/screens/climb/Sky.tsx` for the map. Give a screen with words on it a `shade`.
- `docs/play/`: the built website that GitHub Pages serves to players. Never edit it by hand. After changing the game, the Lead rebuilds it with `rm -rf docs/play && node scripts/build-web-page.mjs docs/play` and commits it.
- `src/types/lesson.ts`: the lesson format. The validator type-checks every lesson against it.
- `src/rules/`: the chess behind the format, shared by the app and the Node tools. Erasable TypeScript only, `.ts` imports, no React.
- Files marked `CONTRACT` in their first line are what other modules build against. The owner may change everything behind the exported names and types, but not the names and types themselves.

Everything in this game is original. Do not use names, characters, art, music or lines from existing games, films or books.

## Commands

```bash
npx tsc --noEmit
npx jest                       # or npx jest src/engine
node --test "scripts/tests/*.test.mjs"
node scripts/chess-lab.mjs help
npx expo start                 # then i, a or w
```

## Working with this stack

- Expo and React Native APIs change every SDK. Before using one, read its types in `node_modules/<pkg>`; do not trust memory.
- Import icons one at a time (`lucide-react-native/icons/swords`), never from the package root, which drags in thousands of modules.
- `npx tsc --noEmit` must stay at zero errors.
