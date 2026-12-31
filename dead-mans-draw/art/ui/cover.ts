/** The face of the game: the title picture and the icon on the phone. */
import { INK, tone } from '../../src/art/color';
import { curve, ellipse, Pen, type P } from '../../src/art/pen';
import { Rng } from '../../src/core/rng';
import { blurred, range, sprite } from '../kit/nature';
import { blank } from '../kit/pixels';
import { Easel } from '../kit/render';
import { sky } from '../kit/sky';
import { World } from '../kit/solid';
import { dusk } from '../places/light';
import { town } from '../places/town';
import type { Output } from '../studio';

interface Pose { hat: 'creased' | 'flat'; coat: 'flying' | 'long'; braid?: boolean }
/** A gunslinger in ink, facing right, feet at the origin, 236 tall. The light is in front of him. */
function gunslinger(pen: Pen, o: Pose, ink: string, rim: string): void {
  const f = (pts: P[]): void => { pen.fill(pts, ink); };
  const edge = (pts: P[], w = 1.9, a = 1): void => { pen.line(pts, w, { color: rim, alpha: a, taper: [0.1, 0.1] }); };
  const flying = o.coat === 'flying';
  // The coat first: it opens at the waist and leaves the legs free.
  f(flying ? [[-14, -158], [-18, -118], [-34, -94], [-60, -76], [-98, -68, 1], [-80, -60], [-94, -44, 1], [-70, -48], [-68, -30, 1], [-46, -48], [-28, -68], [-16, -92], [-6, -112], [-4, -150]] : [[-14, -158], [-18, -118], [-28, -86], [-40, -52], [-50, -26, 1], [-36, -30], [-28, -18, 1], [-16, -52], [-8, -94], [-4, -150]]);
  f(flying ? [[14, -122], [27, -112], [36, -88], [50, -68, 1], [34, -72], [22, -92]] : [[14, -122], [27, -110], [35, -70], [42, -34, 1], [29, -40], [21, -80]]);
  // Legs apart, weight on the back foot.
  f([[-17, -110], [-23, -82], [-31, -54], [-36, -28], [-41, -10], [-51, -4], [-51, 0, 1], [-22, 0, 1], [-23, -10], [-19, -32], [-11, -58], [0, -88], [5, -104]]);
  f([[-1, -108], [6, -82], [14, -54], [19, -28], [20, -10], [18, 0, 1], [49, 0, 1], [46, -5], [33, -10], [31, -30], [30, -56], [27, -84], [20, -108]]);
  f([[-10, -178], [-24, -171], [-27, -158], [-20, -138], [-15, -122], [-18, -102], [21, -102], [19, -122], [22, -142], [24, -160], [20, -172], [9, -178]]);
  // Scarf and head.
  f([[-13, -172], [-10, -190, 1], [0, -182], [11, -180], [17, -186, 1], [19, -170]]);
  f([[-8, -206], [-10, -194], [-6, -184], [3, -177], [10, -178.5], [14.5, -185], [15, -190], [19, -193, 1], [15.5, -199], [15, -207]]);
  if (o.braid) f([[-7, -204], [-16, -190], [-21, -168], [-18, -148], [-22, -134], [-14, -141], [-11, -160], [-10, -182]]);
  if (o.hat === 'creased') { f([[-11, -208], [-11, -222], [-7, -231.5], [1, -229], [9, -233], [15, -226], [17, -209]]); f([[-35, -200, 1], [-28, -205], [-14, -210], [4, -212], [24, -210.5], [37, -205.5], [43, -202, 1], [27, -203.5], [5, -205], [-16, -203.5], [-28, -200]]); } else { f([[-12, -208, 1], [-12.5, -226], [-10, -229.5, 1], [15, -230, 1], [17.4, -225], [17, -208, 1]]); f([[-33, -207.4], [-12, -210.5], [20, -210.5], [40, -207.4], [41, -204.6], [22, -204.4], [-14, -204.4], [-33, -205]]); }
  // The far arm hangs ready; the near one hovers over the iron, elbow out.
  f([[17, -170], [31, -156], [41, -134], [44, -112], [43, -102], [36, -102], [35, -112], [29, -130], [18, -146]]); f([[35, -104], [43, -104], [46, -94], [41, -83, 1], [37, -89], [32, -95]]);
  f([[-18, -173], [-34, -161], [-48, -139], [-54, -124], [-47, -114], [-33, -102], [-26, -108], [-39, -122], [-33, -138], [-20, -152]]); f([[-33, -109], [-24, -110], [-15, -104], [-12, -98, 1], [-19, -98], [-16, -91, 1], [-24, -94], [-28, -89, 1], [-35, -98]]);
  f([[-22, -94, 1], [-13, -100, 1], [-6, -94, 1], [-10, -88], [-8, -60], [-14, -52, 1], [-21, -60], [-20, -86]]);
  // Light comes round the front of everything.
  edge([[13, -230], [16.4, -222], [17, -211]]); edge([[20, -211], [35, -206.4], [42, -202.6]], 2.3); edge([[15.8, -199], [19.2, -193.4], [15.4, -190], [14.8, -185], [10.6, -179]], 1.7);
  edge([[22, -166], [32, -155], [42, -133], [45, -112], [44, -102], [46.4, -94], [42, -85]], 2.2); edge([[24, -156], [22, -140], [19.4, -122]], 1.3, 0.75);
  edge(flying ? [[27, -111], [36, -88], [48, -70]] : [[28, -106], [35.6, -70], [41.6, -38]], 2); edge([[30, -56], [31.4, -30], [33.4, -10], [46, -5], [49, -1]], 2); edge([[-11, -58], [-19, -32], [-23, -10], [-22.6, -1]], 1.6, 0.85); edge([[-12, -99], [-6.4, -94], [-10, -88]], 1.5);
  edge([[-20, -153], [-32, -138], [-38, -122], [-27, -109], [-16, -104]], 1.3, 0.7);
}

function title(): Output {
  const S = 2;
  const [W, H, X0, Y0] = [1700, 790, -425, -325];
  const world = new World(town.eye);
  town.build(world);
  const easel = new Easel(world, town.bounds);
  const look = dusk({ eye: town.eye, weather: [], sun: { x: 0, y: -168, r: 150 }, seed: 101, disc: '#ffe9ae', glow: '#ffbf5e', bands: [], mood: {
    sun: { tint: '#ffb066', lean: '#ff8436', hot: '#ffe09a', rake: 4.6 }, ambient: '#a4767c', shade: '#4a2242', deep: '#1e0c22', fill: 0.01, windows: 0.25, haze: { color: '#c06a3c', glow: '#ffc468', density: 0.00032, from: 1300, reach: 340, height: 420 } } });
  const above = sky({ x0: X0, y0: Y0, w: W / S, h: 330, res: S, seed: 101, brush: 0.7, bands: [[-330, '#5a2436'], [-280, '#7d3238'], [-215, '#b04f34'], [-150, '#dd7f38'], [-100, '#f6ae52'], [0, '#f6ae52']], light: { at: { x: 0, y: -168 }, r: 150, color: '#ffe7a8', glow: '#ffb04e', reach: 420 },
    clouds: [{ y: -285, tall: 54, sx: 330, sy: 24, cover: 0.52, dark: '#4a1e36', body: '#8a3a3a', lit: '#ffac54', seed: 3 }, { y: -150, tall: 40, sx: 300, sy: 9, cover: 0.42, dark: '#b45a34', body: '#e08a3e', lit: '#ffd078', seed: 7, alpha: 0.9 }] });
  const { canvas, ctx } = blank(W, H);
  const fit = (): void => ctx.setTransform(S, 0, 0, S, -X0 * S, -Y0 * S);
  ctx.drawImage(above.canvas, 0, 0);
  const pen = new Pen(ctx, 3);
  fit();
  range(pen, { base: -101, tall: 40, color: '#b4603a', lit: '#e8954c', kind: 'mesa', seed: 5, size: 170, from: -430, to: 430 });
  const region = { x0: X0, x1: X0 + W / S, y1: 70, res: S };
  const [ground, , middle] = town.layers('dusk');
  for (const l of [{ ...ground, ...region, y0: -110 }, { ...middle, ...region, y0: -300, over: undefined }]) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(easel.paint(l, look.mood), 0, (l.y0 - Y0) * S); }
  fit();
  // Heat over the street, then the dark that closes in from the edges.
  const glow = ctx.createRadialGradient(0, -110, 10, 0, -110, 330);
  glow.addColorStop(0, 'rgba(255,214,120,0.5)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = glow; ctx.fillRect(X0, Y0, 850, 395); ctx.globalCompositeOperation = 'multiply';
  const dark = ctx.createLinearGradient(0, -20, 0, 70); dark.addColorStop(0, 'rgba(60,20,34,0)'); dark.addColorStop(1, 'rgba(60,20,34,0.86)'); ctx.fillStyle = dark; ctx.fillRect(X0, -20, 850, 90);
  for (const s of [-1, 1]) { const g = ctx.createLinearGradient(s * 425, 0, s * 250, 0); g.addColorStop(0, 'rgba(70,24,40,0.6)'); g.addColorStop(1, 'rgba(70,24,40,0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(s * 425, s * 250), Y0, 175, 395); }
  ctx.globalCompositeOperation = 'source-over';
  const ink = '#160a12';
  const men: [number, 1 | -1, Pose][] = [[-316, 1, { hat: 'creased', coat: 'flying' }], [318, -1, { hat: 'flat', coat: 'long', braid: true }]];
  for (const [x, face, pose] of men) {
    // Their shadows fall away from the sun, towards us.
    ctx.save(); ctx.globalAlpha = 0.62; ctx.transform(face * 1.02, 0, x * 0.0021, -0.34, x, 10); gunslinger(new Pen(ctx, 1), pose, '#2a0f20', 'rgba(0,0,0,0)'); ctx.restore();
    ctx.save(); ctx.translate(x, 12); ctx.scale(face * 1.16, 1.16); gunslinger(new Pen(ctx, 2), pose, ink, '#ffcf72'); ctx.restore();
  }
  // Dust at their boots, and crows.
  const rng = new Rng(6);
  for (let i = 0; i < 46; i++) { const x = rng.range(-425, 425); const y = rng.range(-6, 34); pen.dry([[x - rng.range(30, 90), y + rng.range(-2, 2)], [x, y - 2], [x + rng.range(30, 90), y + rng.range(-2, 2)]], rng.range(3, 9), rng.chance(0.6) ? '#f0a552' : '#6b2c34', rng.range(0.08, 0.2)); }
  for (const [x, y, s] of [[-180, -286, 1], [-146, -272, 0.7], [196, -262, 0.85]]) pen.fill([[x - 13 * s, y - 5 * s, 1], [x - 5 * s, y - 3 * s], [x, y + 1 * s], [x + 6 * s, y - 4 * s], [x + 14 * s, y - 7 * s, 1], [x + 6 * s, y], [x + 1 * s, y + 5 * s], [x - 5 * s, y + 1 * s]], ink);
  const frame = blurred(sprite(260, 120, 1, (p) => { p.fill([[0, 0, 1], [250, 0, 1], [190, 12, 1], [58, 30, 1], [44, 60, 1], [30, 96, 1], [0, 108, 1]], '#12070f'); }), 7);
  ctx.drawImage(frame, X0 - 14, Y0 - 12); ctx.save(); ctx.scale(-1, 1); ctx.drawImage(frame, X0 - 14, Y0 - 12); ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  new Pen(ctx, 8).grain({ x: 0, y: 0, w: W, h: H }, 9000, '#2a1018', 0.08, 1.4);
  return { path: 'art/ui/title.webp', canvas, quality: 0.86 };
}

/** A dead man under his hat, with the sun behind him. 512 x 512, the important part inside the middle 80 %. */
function badge(ctx: CanvasRenderingContext2D, zoom: number): void {
  const pen = new Pen(ctx, 4);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [at, c] of [[0, '#5b2436'], [0.34, '#a9482f'], [0.66, '#e58d3c'], [1, '#f7bd62']] as const) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (const [y, w, a] of [[70, 420, 0.4], [118, 300, 0.32], [36, 260, 0.35]]) pen.dry([[256 - w * 0.6, y + 8], [256, y], [256 + w * 0.6, y - 6]], 26, '#4a1c32', a, 16);
  ctx.save();
  ctx.translate(256, 262); ctx.scale(zoom, zoom); ctx.translate(-256, -262);
  pen.fill(ellipse(256, 268, 214, 214, 0, 64), '#ffe3a0'); pen.contour(ellipse(256, 268, 214, 214, 0, 64), 7, { color: '#c4672f', alpha: 0.8 });
  const light = { x: 0.35, y: -0.94 };
  const cloth = tone('#5c3140');
  pen.form([[60, 760, 1], [104, 540], [140, 462], [186, 430], [256, 456], [326, 430], [372, 462], [408, 540], [452, 760, 1]], cloth, { depth: 16, core: 7, rim: 4, outline: 9, light });
  pen.fold([[186, 446], [214, 486], [206, 520]], cloth, 6); pen.fold([[326, 446], [300, 488], [310, 520]], cloth, 6, -1);
  const bone = tone('#ead9b4');
  pen.form([[196, 392, 1], [202, 430], [226, 456], [256, 462], [286, 456], [310, 430], [316, 392, 1], [288, 408], [256, 412], [224, 408]], bone, { depth: 14, core: 6, rim: 3, outline: 8, light });
  const skull = curve([[146, 210], [140, 252], [144, 292], [158, 318], [178, 334], [188, 356], [192, 384], [206, 400], [230, 408], [256, 410], [282, 408], [306, 400], [320, 384], [324, 356], [334, 334], [354, 318], [368, 292], [372, 252], [366, 210]]);
  pen.form(skull, bone, { depth: 20, core: 9, rim: 4, outline: 10, light });
  pen.inside(skull, () => {
    pen.fill([[120, 180, 1], [392, 180, 1], [392, 258, 1], [330, 272], [256, 278], [182, 272], [120, 258, 1]], bone.deep, 0.82);
    pen.line([[166, 312], [184, 322], [206, 318]], 6, { color: bone.deep }); pen.line([[346, 312], [328, 322], [306, 318]], 6, { color: bone.deep });
    for (let i = -3; i <= 3; i++) pen.line([[256 + i * 17, 366], [256 + i * 17.5, 404]], 5, { taper: [0.5, 0.9] });
    pen.line([[196, 368], [256, 376], [316, 368]], 4.5, { taper: [0.2, 0.2] });
    pen.hatch({ x: 140, y: 280, w: 50, h: 90 }, { angle: -0.9, gap: 9, w: 3, alpha: 0.5 });
  });
  for (const m of [-1, 1]) { pen.fill([[256 + m * 22, 288], [256 + m * 32, 262], [256 + m * 62, 254], [256 + m * 86, 270], [256 + m * 84, 300], [256 + m * 60, 318], [256 + m * 34, 310]], INK); }
  pen.fill([[256, 306], [272, 334], [274, 348], [262, 346], [256, 338], [250, 346], [238, 348], [240, 334]], INK);
  pen.fill(ellipse(206, 288, 8, 8), '#ffb347'); pen.fill(ellipse(208, 286, 3.6, 3.6), '#fff2cc');
  const felt = tone('#2b1e24');
  pen.form([[148, 214, 1], [152, 150], [168, 96], [198, 72], [232, 90], [256, 98], [284, 86], [318, 70], [346, 98], [360, 150], [364, 214, 1]], felt, { depth: 24, core: 11, rim: 5, outline: 10, light });
  pen.fold([[232, 92], [244, 130], [236, 168]], felt, 7); pen.fold([[284, 88], [272, 128], [280, 160]], felt, 7, -1);
  pen.form([[148, 184, 1], [256, 196], [364, 184, 1], [365, 216, 1], [147, 216, 1]], tone('#a9763a', 0.3), { depth: 7, outline: 7, light });
  pen.form([[34, 196], [76, 214], [148, 212], [256, 220], [364, 212], [436, 214], [480, 194], [470, 226], [420, 250], [340, 256], [256, 262], [172, 256], [92, 250], [44, 228]], felt, { depth: 13, core: 6, rim: 5, outline: 10, light });
  // The shot that did it.
  pen.fill(ellipse(312, 142, 12, 11), '#ffe3a0'); pen.contour(ellipse(312, 142, 12, 11), 6); for (const a of [0.3, 1.5, 2.9, 4.4]) pen.line([[312 + Math.cos(a) * 14, 142 + Math.sin(a) * 13], [312 + Math.cos(a) * 32, 142 + Math.sin(a) * 28]], 5, { taper: [1, 0] });
  ctx.restore();
}
function icons(): Output[] {
  const make = (size: number, zoom: number, round: boolean): HTMLCanvasElement => {
    const big = blank(1024, 1024);
    big.ctx.scale(2, 2);
    if (round) { big.ctx.beginPath(); big.ctx.roundRect(0, 0, 512, 512, 104); big.ctx.clip(); }
    badge(big.ctx, zoom);
    let from = big.canvas;
    // Halving step by step keeps the ink crisp at 180 pixels.
    while (from.width / 2 >= size) { const n = blank(from.width / 2, from.width / 2); n.ctx.imageSmoothingQuality = 'high'; n.ctx.drawImage(from, 0, 0, n.canvas.width, n.canvas.width); from = n.canvas; }
    const { canvas, ctx } = blank(size, size);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(from, 0, 0, size, size);
    return canvas;
  };
  return ([['icon-512', 512, 1, true], ['icon-192', 192, 1, true], ['icon-maskable-512', 512, 0.78, false], ['apple-touch-icon', 180, 1, false]] as const).map(([name, size, zoom, round]) => ({ path: `icons/${name}.png`, canvas: make(size, zoom, round), type: 'image/png' as const }));
}
export const cover = (names: string[]): Output[] => [...(!names.length || names.includes('title') ? [title()] : []), ...(!names.length || names.includes('icons') ? icons() : [])];
