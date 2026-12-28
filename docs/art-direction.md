# Art direction

**An antique chess manual that came alive at night.** Engraved silhouettes, candlelight, sealing wax. Big, quiet, old. Then something small and silly walks through it.

Everything is drawn by us in SVG and code. Do not imitate the look, characters or layouts of any existing game or app.

## The one loud thing

The climb. A tall broken board rising from the dungeon to the dawn, with your lanterns lit behind you. Spend the drama there and in boss fights. Lesson screens stay calm so the board can be read.

## Colour

Tokens live in `src/theme/tokens.ts`; world palettes in `src/theme/worlds.ts`. Use them, never raw hex, except inside illustrations.

- The dark is `lampblack`. Panels are `soot`, raised parts `ash`, edges `hairline`.
- `lantern` means progress, reward, "press this". One lantern-coloured button per screen.
- `wax` means hearts, damage, danger, seals, and Sir Pawnsalot's plume.
- `verdigris` means correct. Never rely on colour alone: pair it with a word or an icon.
- Text is `bone`; secondary text is `boneDim` or `moon`. No text below 4.5:1 contrast.

## Type

- `banner`, `title`, `name` (IM Fell small caps): big moments, titles, names of people and places.
- `story` (IM Fell italic): the narrator, a line at a time.
- `prompt`, `body`, `label`, `small` (Alegreya Sans): everything the player must read and act on.
- Sentence case. No all-caps labels, no letter-spaced captions above headings.

## Shape and material

- Buttons are slabs with a visible lip that sinks when pressed. The press is instant; the sound and haptic land with it.
- Panels are dark card with a fine hairline, corners at `radius.m`. Not everything is a card: prefer things standing on the ground.
- Figures are backlit silhouettes with a thin rim of light on one side and exactly one glowing detail (eyes, a lantern, a slit).
- Ruins are chess pieces the size of cathedrals, half buried, in flat layers of mist.
- Two huge clock faces hang in the sky like moons. One is lit, one is dark. Their hands never move until lesson 100.

## Motion

- Answers to the player's own action: fast, 120-250 ms, a little springy.
- The world: very slow. Mist drifts, a lantern flickers, a plume sways. Nothing loops faster than two seconds.
- Big moments (arrival, seal cracking, victory, falling): one at a time, wide and slow, 1.5-2.5 s, tap to skip.
- Respect reduced motion: use `useCalm()` from `src/progression`. When true, cut to the end state and drop loops, shakes and confetti.
- Animate transforms and opacity only. The map must scroll at full speed on a cheap phone.

## Layout

- Phone first, portrait, from 360x640 up. Content is one column, at most `MAX_WIDTH` wide, centred on tablets.
- Everything tappable is at least 44 points in both directions.
- The board is as large as the screen allows and never scrolls. On a short phone, shrink the furniture, not the board, down to a floor of 264.
- Titles and speech are left-aligned. Only big moments are centred.

## Words

Buttons say what happens: "Start", "Check", "Break the seal", "Try again", "Leave". The interface speaks plainly. The characters do the joking.
