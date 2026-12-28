/** Feathers and tufts, computed once per shape. Units are the 200-unit art box. */

export type Pt = readonly [number, number];

export interface FeatherShape {
  /** Cubic curve from the root to the tip. */
  spine: readonly [Pt, Pt, Pt, Pt];
  /** Half the width at the widest point. */
  width: number;
  /** Tufts on each side. */
  tufts: number;
  /** 0 is a soft curl, 1 is a spike. */
  spike?: number;
  /** How far tufts lean towards the tip, as a share of the spine. */
  sweep?: number;
  /** Where along the spine it is widest, 0 to 1. */
  belly?: number;
}

const round = (n: number) => Math.round(n * 10) / 10;
const xy = (p: Pt) => `${round(p[0])} ${round(p[1])}`;
const add = (p: Pt, d: Pt, k: number): Pt => [p[0] + d[0] * k, p[1] + d[1] * k];

function along(spine: FeatherShape['spine'], t: number): { at: Pt; ahead: Pt; side: Pt } {
  const [a, b, c, d] = spine;
  const u = 1 - t;
  const at: Pt = [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
  const length = Math.hypot(dx, dy) || 1;
  const ahead: Pt = [dx / length, dy / length];
  return { at, ahead, side: [-ahead[1], ahead[0]] };
}

/** Width along the spine, 0 to 1: narrow at the root, full at the belly, tapering to the tip. */
function profile(t: number, belly: number): number {
  if (t < belly) return 0.2 + 0.8 * Math.sin((t / belly) * (Math.PI / 2)) ** 0.8;
  return Math.max(0.05, 1 - ((t - belly) / (1 - belly)) ** 1.9);
}

/** The outline of a feather as one closed path. */
export function feather({ spine, width, tufts, spike = 0, sweep = 0.08, belly = 0.55 }: FeatherShape): string {
  const length = Math.hypot(spine[3][0] - spine[0][0], spine[3][1] - spine[0][1]) + width;
  const reach = (t: number) => width * profile(t, belly);
  const edge = (sign: 1 | -1) => {
    const out: string[] = [];
    const step = 0.94 / tufts;
    for (let i = 0; i < tufts; i++) {
      const from = i * step;
      const to = from + step;
      const start = along(spine, from);
      const end = along(spine, to);
      const tip = along(spine, Math.min(1, to + sweep * (1 - spike * 0.6)));
      const wide = reach((from + to) / 2) * (i % 2 ? 0.9 : 1.04);
      const inner = wide * (0.62 - spike * 0.34);
      const notch = add(start.at, start.side, sign * reach(from) * (0.62 - spike * 0.34));
      const point = add(tip.at, tip.side, sign * wide * (1 + spike * 0.35));
      const next = add(end.at, end.side, sign * inner);
      const swell = 1 - spike;
      const c1 = add(add(notch, start.side, sign * wide * 0.62 * swell), start.ahead, length * step * 0.1);
      const c2 = add(add(point, tip.ahead, -length * step * 0.55 * swell), tip.side, sign * wide * 0.16 * swell);
      const c3 = add(add(next, end.side, sign * wide * 0.16 * swell), end.ahead, length * step * 0.32 * swell);
      out.push(`C${xy(c1)} ${xy(c2)} ${xy(point)}Q${xy(c3)} ${xy(next)}`);
    }
    return out;
  };
  const root = along(spine, 0);
  const tip = spine[3];
  const near = along(spine, 0.94);
  const right = edge(1);
  const left = edge(-1);
  const startRight = add(root.at, root.side, reach(0) * (0.62 - spike * 0.34));
  const startLeft = add(root.at, root.side, -reach(0) * (0.62 - spike * 0.34));
  return `M${xy(startRight)}${right.join('')}Q${xy(add(near.at, near.side, width * 0.3))} ${xy(tip)}Q${xy(add(near.at, near.side, -width * 0.3))} ${xy(add(near.at, near.side, -reach(0.9) * 0.5))}${reverseEdge(left, startLeft)}Z`;
}

/** Walks a list of "C.. ..Q.." commands backwards, so both sides of a feather join into one outline. */
function reverseEdge(commands: string[], start: Pt): string {
  const nodes: number[][] = [[start[0], start[1]]];
  for (const command of commands) nodes.push((command.match(/-?[\d.]+/g) ?? []).map(Number));
  const out: string[] = [];
  for (let i = nodes.length - 1; i > 0; i--) {
    const [c1x, c1y, c2x, c2y, px, py, qx, qy] = nodes[i] as [number, number, number, number, number, number, number, number, number, number];
    const from = nodes[i - 1]!;
    const back = from.slice(-2);
    out.push(`Q${qx} ${qy} ${px} ${py}C${c2x} ${c2y} ${c1x} ${c1y} ${round(back[0]!)} ${round(back[1]!)}`);
  }
  return out.join('');
}

/** The quill: the spine itself, stopping short of the tip. */
export function quill({ spine }: FeatherShape, until = 0.86): string {
  const points: string[] = [];
  for (let i = 0; i <= 10; i++) points.push(xy(along(spine, (i / 10) * until).at));
  return `M${points.join('L')}`;
}

/** Short strokes that follow the tufts, for engraved detail. */
export function barbs({ spine, width, belly = 0.55 }: FeatherShape, count: number): string {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const t = (i / (count + 1)) * 0.9;
    const from = along(spine, t);
    const to = along(spine, Math.min(1, t + 0.1));
    const wide = width * profile(t, belly) * 0.74;
    for (const sign of [1, -1]) {
      out.push(`M${xy(add(from.at, from.side, sign * 1.5))}Q${xy(add(from.at, from.side, sign * wide * 0.7))} ${xy(add(to.at, to.side, sign * wide))}`);
    }
  }
  return out.join('');
}
