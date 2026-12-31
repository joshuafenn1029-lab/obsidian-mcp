/** The effects. ?sheet shows the painted sheet; otherwise every row is one effect and every column a moment. ?night, ?set=guns|hits. */
import { Application, Container, Graphics, Text } from 'pixi.js';
import { Fx } from '../src/fx';
import { sheetCanvas, type FlashStyle } from '../src/fx/atlas';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
if (q.has('sheet')) {
  const t0 = performance.now();
  const sheet = sheetCanvas();
  console.info('sheet', sheet.width, sheet.height, `${(performance.now() - t0).toFixed(0)} ms`);
  canvas.width = sheet.width; canvas.height = sheet.height;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = q.get('bg') ?? '#8f7a62'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(sheet, 0, 0);
} else {
  const night = q.has('night');
  const app = new Application();
  await app.init({ canvas, width: innerWidth, height: innerHeight, resolution: devicePixelRatio, autoDensity: true, antialias: true, preference: 'webgl', background: night ? 0x232b45 : 0xd9a45c, autoStart: false, sharedTicker: false });
  const at = { x: -40, y: -60 };
  const guns: FlashStyle[] = ['standard', 'heavy', 'light', 'long', 'firework', 'grave', 'silver'];
  const hat = () => { const g = new Graphics().roundRect(-24, -3, 48, 6, 3).fill(0x3a2a20).circle(0, -8, 12).fill(0x3a2a20); return g; };
  const hits: [string, (fx: Fx) => void][] = [
    ['chest', (fx) => fx.blood(at, 0.1, 1)], ['wound and pool', (fx) => { fx.blood(at, -0.2, 0.6); fx.pool(0, 1); }], ['metal', (fx) => fx.sparks(at, 0)], ['wood', (fx) => fx.debris(at, 'wood')], ['glass', (fx) => fx.debris(at, 'glass')], ['dirt', (fx) => fx.debris({ x: 0, y: 0 }, 'dirt')],
    ['body falls', (fx) => fx.dust({ x: 0, y: 3 }, 1.6)], ['hat', (fx) => fx.toss(hat(), { x: -30, y: -70 }, { x: 60, y: -120 }, 7, 'hat')],
  ];
  const rows: [string, (fx: Fx) => void][] = q.get('set') === 'hits' ? hits : guns.map((g) => [g, (fx) => { fx.muzzle(at, 0, g); fx.tracer(at, { x: 400, y: -64 }, 0.084); }]);
  const cols = q.get('set') === 'hits' ? [0.02, 0.05, 0.12, 0.3, 0.6, 1.2, 2.6] : [0.008, 0.024, 0.045, 0.07, 0.2, 0.7, 1.8];
  const [w, h] = [innerWidth / cols.length, innerHeight / rows.length];
  rows.forEach(([name, go], r) => cols.forEach((t, c) => {
    const fx = new Fx({ blood: 'full', flashes: true, quality: 'high' });
    if (night) fx.ambient = 0x8d9cc8;
    go(fx);
    for (let k = 0; k < t - 1e-6; k += 1 / 240) fx.update(1 / 240, 0.4);
    const cell = new Container();
    const mask = new Graphics().rect(w * c, h * r, w - 1, h - 1).fill(0xffffff);
    const world = new Container();
    world.position.set(w * (c + 0.42), h * (r + 1) - 16); world.scale.set(h / 125);
    world.addChild(new Graphics().rect(-400, 0, 800, 60).fill(night ? 0x2f3550 : 0xc48c49), fx.behind, fx.front);
    cell.addChild(world, mask); cell.mask = mask;
    const label = new Text({ text: `${c ? '' : `${name}  `}${t}`, style: { fontSize: 11, fill: night ? 0xffffff : 0x221100 } }); label.position.set(w * c + 3, h * r + 2);
    app.stage.addChild(cell, label);
  }));
  app.renderer.render(app.stage);
}
(window as unknown as { __ready: boolean }).__ready = true;
