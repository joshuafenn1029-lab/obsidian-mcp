# Known issues and unfinished things

Nothing is hidden here. Newest first.

- **Both die too often** at high levels (15 to 22 %, meant to be about 5 %; `node tools/mutual.mjs`). Shorter last breaths did not cure it: equal shooters simply fire within 0.2 s of each other. Wanted: whoever fired first wins; the later bullet of a man already mortally hit only wounds, unless the two shots were less than 0.04 s apart. Owner: combat.
- No sound yet: `src/audio/index.ts` is silent.
- The Shooting Gallery and the Quick-Draw Drill are not built; their handbills say so.
- The revolver in the hand and the grip button are stand-ins. Acting, falls and finishing shots are rough; in kneeling and lying poses a foot goes below the ground.
- After the first lesson the game goes to Dustwater instead of the menu.
- Never pressed by a test: buying, training, collecting a job, saving an outfit, save codes and reset on their screens (the rules behind them are tested).
- Not tried on a real iPhone or Android phone yet. Only Chromium's phone emulation.
