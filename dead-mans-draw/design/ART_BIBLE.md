# Art bible

**A dime novel that bleeds.** Every frame could be the cover of a cheap, lurid, beautifully drawn Western from 1884: ink and gouache on tired paper. Then somebody gets shot on it.

Everything is drawn with `src/art/pen.ts` and coloured with `tone()` from `src/art/color.ts`. That is not a convenience, it is the style.

## Five rules

1. **The light stands between them.** The sun, the lamp or the moon is low, in the middle of the picture, between the two duelists. In character space it comes from the upper right (`LIGHT`). Faces and gun hands catch it; backs are in shadow. The enemy is mirrored, so it holds for him too.
2. **Red is earned.** `BLOOD` belongs to blood, the word "Draw!", stamps and wax, and the finishing panel. Nothing else in the world is that red. Cloth reds are madder, brick and wine.
3. **Ink has weight.** Outlines come from `contour`: thin towards the light, heavy away from it. Lines come from `line`: they start and lift. Never a uniform `stroke()`, never pure black (`INK` is brown-violet).
4. **One hard shadow.** Flat paint, one shadow with a sharp edge, a darker core, a thin warm rim. No soft gradients on people or things. Gradients are for sky, glass, smoke and lamplight. Shadows go violet, lights go warm; `tone()` does it.
5. **Silhouette first.** Every hat, coat and rock must be recognisable filled in black at the size it has on a phone. If it is not, change the shape, not the detail.

Texture comes from hatching, dry brush and specks, always inside the shape and always quieter than the outline. When in doubt, take a line away.

## Line weights (units; a figure is 232 tall)

| | |
|---|---|
| Outline of a figure's big shapes | 1.8 - 2.2 |
| Outline of smaller things (hat band, hand, buckle) | 0.9 - 1.3 |
| Folds, seams, features of a face | 0.7 - 1.1 |
| Hatching and texture | 0.35 - 0.6 at 30-50 % |
| Background, near / middle / far | 1.6 / 1.0 / none, only shapes |

## People

Six heads tall, a little wide in the shoulder, big hands, big boots, bigger hats. Real proportions with one thing pushed: a jaw, a nose, a moustache, a stoop. Never cute, never superheroic, never glamour poses: women here are as dusty, armed and dangerous as men, and dressed for the same weather.

They stand in three-quarter view, chest turned a little to us, facing right. The right (gun) shoulder is the one nearer to us and sits on the picture's left side of the chest.

- **Faces** are built from planes: brow, cheekbone, nose, jaw. The hat throws a hard shadow across the eyes; the eyes catch one dot of light. Lines around the mouth and eyes, not smooth cartoon skin. Expressions change brow, lids and mouth.
- **Cloth** hangs from where it is held: shoulder, belt, knee, cuff. Folds start there. Two or three good folds per part, not ten.
- **Wear** says who they are: dust to the knee, a patched elbow, a sweat line on the band, a bent brim. The starter outfit is poor. A legendary is not cleaner, it is better cut.
- **Metal** has a hard near-white streak next to a hard dark one.

## Places

Three depths, each with less ink, less contrast and more of the sky's colour than the one before it. The figures always have the strongest contrast in the picture.

- **Behind the duelists' heads and hands** (roughly 250 units up, 160 to 460 to either side of the middle) keep it calm: no signs, window grids or bright edges there.
- Perspective runs to a vanishing point between the two men, near the horizon. Streets, tracks and rafters all point at the gap they are shooting across.
- The ground is a stage: a clear, light band where the feet stand, darker towards us.
- One landmark per place that you could draw from memory. Two places never share a composition with the colours changed.
- Something moves: dust, a sign, a lamp, a crow. One loud thing, the rest barely.
- Night is blue-violet with one warm source. It is never just the day made dark, and the figures must still read.

| Place | Palette | Landmark |
|---|---|---|
| Main Street | amber sky, umber wood, violet shade | the church tower and its bell at the end of the street |
| Saloon | lamp gold, bottle green, mahogany | the long bar and its cracked mirror |
| Badlands | coral, rust, pale turquoise sky | a rock arch like a trigger guard |
| High Pines | blue-green, snow, cold rose dusk | the hanging tree |
| Ghost Town | moonlit teal, bleached bone | the broken water tower |
| Railroad | steam grey, signal yellow, iron | the locomotive, waiting |
| Ranch | wheat, barn madder, big sky | the windmill |
| Mining Camp | sulphur, slate, furnace orange | the headframe over the shaft |
| Boot Hill | ash, plum, bone-white moon | the dead oak and the open grave |

## Screens

Interfaces are **things**: boards, posters, ledgers, leather, brass plates, receipts. They were made by somebody in this town with the tools they had.

- **Wood** for places you go, **paper** for things you read, **leather and brass** for things you own and press.
- Display face: Sancreek for a few large words. Text and labels: Arbutus Slab. Handwriting: La Belle Aurore, for notes people left. Nothing else.
- Dark ground, warm light, one bright thing per screen: the thing to press.
- Text at least 4.5:1 against what it sits on, at least 0.72 rem, buttons at least 2.75 rem in both directions with visible gaps between them.
- Left-aligned, except on posters and in big moments. Sentence case, except on posters, where the printer shouts.
- Not everything is a card. Prefer nails, pins, shelves, hooks, pages and edges to rounded boxes.
- A press moves the thing at once and makes a sound. Nothing depends on hover.

## Motion

- Answers to the thumb: 80-200 ms. The world: slow. Big moments (stamp, reveal, finishing shot): one at a time, 1-2.5 s, skippable.
- Anticipation, snap, settle. A stamp is lifted before it falls. A gun is gripped before it moves.
- Violence is quick, then quiet. The shot takes no time; the hat takes forever to land.

## Violence

Mature and graphic, never comic. Blood is dark, wet and directional: it goes the way the bullet went. Holes are small, stains grow. No gore for its own sake: no exposed organs, no severed parts, no lingering on suffering. A death is a full stop. The blood setting (full, less, off) is honoured everywhere.

## What the owner's second set of pictures asks for (30 December)

Mood and proportion only; none of it is to be copied, and no real company or place names on signs.

**People: heavier.** Broad, sloping shoulders, thick coats that flare from the waist, feet planted wide. Leather in layers: two belts, a bandolier, straps round the thigh, gauntlets with deep cuffs, tall boots folded at the knee, spurs. The brim hides the eyes; below it scars, stubble, lank long hair. Clothes nearly all dark and dusty, with **one** strong accent: a sash with a long fringed tail, a vest, a scarf. Torn hems on long coats. Women exactly as dangerous: cropped hair and crossed bandoliers, a braid over a duster, a bodice and hitched skirt with a full gun belt.

**Places: bigger and with more dark in them.**
- High Pines: a wall of huge pale granite peaks, mist round the feet of the trees, a grey dead trunk framing one lower corner.
- Badlands: one canyon wall in deep violet-brown shade, the other blazing orange in stacked blocks, a strip of hard blue sky with flat clouds.
- Railroad: a wooden depot with a deep porch roof, a water tower, telegraph poles running to the vanishing point, the engine coming with its lamp lit and its smoke leaning, low sun.
- Saloon: heavy beams, the long bar with its shelves of bottles, separate pools of lamplight with real darkness between them, a barman who has stopped polishing.
- Main Street at night: an enormous moon in a ring of torn cloud, blue-black fronts, two porches burning lamp-orange. Sheriff on one side, saloon on the other.
