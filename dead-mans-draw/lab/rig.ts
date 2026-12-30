/** Every stance of the skeleton with its hit shapes. */
import { Animator, idleIntent, type Intent } from '../src/rig/animator';
import { hitShapes } from '../src/rig/hit';
import { bodySpec, fromBone, type BoneId } from '../src/rig/skeleton';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const dpr = devicePixelRatio;
canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; canvas.style.width = '100%';
const ctx = canvas.getContext('2d')!;
ctx.scale(dpr, dpr);
const aim = { x: 400, y: -165 };
const views: [string, Partial<Intent>][] = [
  ['idle', {}], ['hover', { stance: 'hover' }], ['draw .5', { stance: 'draw', drawT: 0.5, aimAt: aim }], ['aim', { stance: 'aim', aimAt: aim }],
  ['aim F', { stance: 'aim', aimAt: aim, hand: 'F', hurtN: true }], ['kneel aim', { stance: 'aim', aimAt: aim, kneeling: true }], ['doubled', { stance: 'hover', doubled: true }], ['down', { stance: 'down', down: { manner: 'killed', zone: 'chest' } }],
];
const colors: Record<string, string> = { head: '#d33', chest: '#e80', stomach: '#cc0', armN: '#06c', armF: '#6ad', legN: '#080', legF: '#6b6', hat: '#a5a', gun: '#000' };
const body = bodySpec('male', 'average');
const step = innerWidth / views.length;
views.forEach(([name, over], i) => {
  const a = new Animator(body, 3);
  const intent = { ...idleIntent(), ...over };
  for (let t = 0; t < 1.4; t += 1 / 60) a.update(1 / 60, intent);
  const s = a.solved;
  ctx.save(); ctx.translate(step * (i + 0.42), innerHeight - 40); const k = Math.min(1.25, (innerHeight - 70) / 262); ctx.scale(k, k);
  ctx.strokeStyle = '#0005'; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(70, 0); ctx.stroke();
  for (const h of hitShapes(s, body, { hat: true, gun: a.pose.gun }).reverse()) { ctx.strokeStyle = colors[h.part]!; ctx.globalAlpha = 0.42; ctx.lineCap = 'round'; ctx.lineWidth = h.r * 2; ctx.beginPath(); ctx.moveTo(h.a.x, h.a.y); ctx.lineTo(h.b.x + 0.01, h.b.y); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.strokeStyle = '#221'; ctx.lineWidth = 1.5;
  const line = (...bones: BoneId[]) => { ctx.beginPath(); bones.forEach((b, n) => (n ? ctx.lineTo(s[b].x, s[b].y) : ctx.moveTo(s[b].x, s[b].y))); ctx.stroke(); };
  line('pelvis', 'spine', 'chest', 'neck', 'head'); line('armN1', 'armN2', 'handN'); line('armF1', 'armF2', 'handF'); line('legN1', 'legN2', 'footN'); line('legF1', 'legF2', 'footF');
  const nose = fromBone(s, 'head', { x: 20, y: -16 }); ctx.fillRect(nose.x - 1.5, nose.y - 1.5, 3, 3);
  ctx.fillStyle = '#221'; ctx.font = '12px sans-serif'; ctx.fillText(name, -20, 18); ctx.restore();
});
(window as unknown as { __ready: boolean }).__ready = true;
