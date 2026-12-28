/** Eyes, brows and mouths for everyone who is not Sir Pawnsalot. One mood table, many faces. */
import { memo } from 'react';
import { Circle, Defs, G, Path } from 'react-native-svg';
import type { Mood } from '../../types/lesson';
import { Glow, Ink, useInkId, type Frame } from './kit';

const n = (value: number) => Math.round(value * 10) / 10;

export interface EyeShape {
  /** Half width and half height. */
  w: number;
  h: number;
  /** Share hidden by the upper lid at the left and right corner. */
  lid?: readonly [number, number];
  /** Share pushed up by the cheek. */
  cheek?: number;
}

/** The part of an eye that shows between its lids. */
export function eyePath(cx: number, cy: number, { w, h, lid = [0, 0], cheek = 0 }: EyeShape): string {
  const points: string[] = [];
  const steps = 36;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const x = Math.cos(angle);
    const top = -1 + 2 * (lid[0] + ((lid[1] - lid[0]) * (x + 1)) / 2);
    const bottom = 1 - 2 * cheek * (1.25 - x * x * 0.7);
    const y = Math.min(Math.max(Math.sin(angle), top), Math.max(bottom, top + 0.06));
    points.push(`${n(cx + x * w)} ${n(cy + y * h)}`);
  }
  return `M${points.join('L')}Z`;
}

interface Gaze {
  /** Width and height, as shares of the normal eye. */
  open: readonly [number, number];
  /** Upper lid at the outer and the inner corner. */
  lid: readonly [number, number];
  cheek: number;
  /** Right, down, size, as shares of the eye. Null: shut and content. */
  pupil: readonly [number, number, number] | null;
  /** Height of the brow above the eye at the outer end, the inner end, and its arch. In eye radii. */
  brow: readonly [number, number, number];
}

const GAZES: Record<Mood, Gaze> = {
  happy: { open: [1, 1.02], lid: [0, 0], cheek: 0.16, pupil: [0.12, 0, 1], brow: [0.45, 0.6, 0.4] },
  excited: { open: [1.14, 1.2], lid: [0, 0], cheek: 0.05, pupil: [0.1, -0.05, 1.2], brow: [0.7, 0.95, 0.45] },
  thinking: { open: [1, 1.02], lid: [0.04, 0], cheek: 0, pupil: [0.36, -0.36, 0.9], brow: [0.65, 0.85, 0.35] },
  smug: { open: [1, 1], lid: [0.46, 0.46], cheek: 0.04, pupil: [0.34, 0.14, 0.9], brow: [0.05, 0, 0.05] },
  shocked: { open: [1.16, 1.3], lid: [0, 0], cheek: 0, pupil: [0.05, 0, 0.42], brow: [0.95, 1.15, 0.5] },
  sad: { open: [1, 1], lid: [0.48, 0.1], cheek: 0, pupil: [0.05, 0.28, 1.02], brow: [0, 0.8, 0.1] },
  proud: { open: [1, 0.8], lid: [0, 0], cheek: 0, pupil: null, brow: [0.5, 0.7, 0.4] },
  determined: { open: [1.02, 1], lid: [0.06, 0.5], cheek: 0.03, pupil: [0.22, 0.1, 0.92], brow: [0.55, -0.3, 0] },
};
/** Two moods are lopsided: the second eye does something else. */
const SECOND: Partial<Record<Mood, Partial<Gaze>>> = {
  thinking: { lid: [0.28, 0.32], brow: [0.05, -0.05, 0.05] },
  smug: { brow: [0.75, 0.95, 0.5] },
};
const gazeFor = (mood: Mood, second: boolean): Gaze => (second ? { ...GAZES[mood], ...SECOND[mood] } : GAZES[mood]);

export interface EyeSpot {
  x: number;
  y: number;
  /** Radius. */
  r: number;
  /** Which way its inner corner points: 1 right, -1 left. */
  inner: 1 | -1;
}

interface EyesProps {
  mood: Mood;
  eyes: readonly EyeSpot[];
}

/** The smallest canvas that holds every eye with `room` radii around it. On a phone each canvas is a bitmap. */
function around(eyes: readonly EyeSpot[], room: number): Frame {
  const left = Math.min(...eyes.map(({ x, r }) => x - r * room));
  const top = Math.min(...eyes.map(({ y, r }) => y - r * room));
  const right = Math.max(...eyes.map(({ x, r }) => x + r * room));
  const bottom = Math.max(...eyes.map(({ y, r }) => y + r * room));
  return [left, top, right - left, bottom - top];
}

const shapeOf = (gaze: Gaze, { r, inner }: EyeSpot): EyeShape => ({
  w: r * gaze.open[0],
  h: r * gaze.open[1],
  lid: inner === 1 ? gaze.lid : [gaze.lid[1], gaze.lid[0]],
  cheek: gaze.cheek,
});

export const Eyes = memo(function Eyes({ mood, eyes, color, glow, halo = 2.1 }: EyesProps & { color: string; glow: string; halo?: number }) {
  const id = useInkId();
  return (
    <Ink frame={around(eyes, Math.max(1.6, halo))}>
      <Defs>{eyes.map((eye, i) => <Glow key={i} id={`${id}${i}`} at={[eye.x, eye.y]} r={eye.r * halo} color={glow} strength={0.55} />)}</Defs>
      {eyes.map((eye, i) => {
        const gaze = gazeFor(mood, i === 1);
        const { x, y, r } = eye;
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={r * halo} fill={`url(#${id}${i})`} />
            {gaze.pupil
              ? <Path d={eyePath(x, y, shapeOf(gaze, eye))} fill={color} />
              : <Path d={`M${x - r} ${y - r * 0.15}Q${x} ${y + r} ${x + r} ${y - r * 0.15}`} stroke={color} strokeWidth={r * 0.42} strokeLinecap="round" fill="none" />}
          </G>
        );
      })}
    </Ink>
  );
});

export const Pupils = memo(function Pupils({ mood, eyes, color, size = 0.48, spark }: EyesProps & { color: string; size?: number; spark?: string }) {
  return (
    <Ink frame={around(eyes, 1.7)}>
      {eyes.map((eye, i) => {
        const gaze = gazeFor(mood, i === 1);
        if (!gaze.pupil) return null;
        const [dx, dy, scale] = gaze.pupil;
        const r = eye.r * size * scale;
        const x = eye.x + dx * eye.r;
        const y = eye.y + dy * eye.r + (gaze.lid[0] + gaze.lid[1]) * eye.r * 0.35;
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={r} fill={color} />
            {spark && scale > 0.6 && <Circle cx={x - r * 0.36} cy={y - r * 0.38} r={r * 0.3} fill={spark} />}
          </G>
        );
      })}
    </Ink>
  );
});

export const Brows = memo(function Brows({ mood, eyes, color, weight = 0.45 }: EyesProps & { color: string; weight?: number }) {
  return (
    <Ink frame={around(eyes, 3)}>
      {eyes.map((eye, i) => {
        const [outer, inner, arch] = gazeFor(mood, i === 1).brow;
        const { x, y, r } = eye;
        const [left, right] = eye.inner === 1 ? [outer, inner] : [inner, outer];
        const y1 = y - r * (1.2 + left);
        const y2 = y - r * (1.2 + right);
        return <Path key={i} d={`M${n(x - r)} ${n(y1)}Q${n(x)} ${n((y1 + y2) / 2 - arch * r)} ${n(x + r)} ${n(y2)}`} stroke={color} strokeWidth={r * weight} strokeLinecap="round" fill="none" />;
      })}
    </Ink>
  );
});

export interface MouthSpot {
  x: number;
  y: number;
  /** Half width. */
  w: number;
}

/** Line mouths are strokes; open ones are filled with `inside`. */
export const Mouth = memo(function Mouth({ mood, at: { x, y, w }, color, inside, teeth, weight = 0.2 }: { mood: Mood; at: MouthSpot; color: string; inside: string; teeth?: string; weight?: number }) {
  const p = (dx: number, dy: number) => `${n(x + dx * w)} ${n(y + dy * w)}`;
  const line = { stroke: color, strokeWidth: w * weight, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const art = () => {
    switch (mood) {
      case 'happy': return <Path d={`M${p(-1, -0.12)}Q${p(0, 0.75)} ${p(1, -0.16)}`} {...line} />;
      case 'excited': return (
        <>
          <Path d={`M${p(-1, -0.3)}Q${p(0, 0)} ${p(1, -0.34)}Q${p(0.95, 0.95)} ${p(0, 0.95)}Q${p(-0.95, 0.95)} ${p(-1, -0.3)}Z`} {...line} fill={inside} />
          {teeth && <Path d={`M${p(-0.88, -0.18)}Q${p(0, 0.1)} ${p(0.88, -0.2)}L${p(0.8, 0.12)}Q${p(0, 0.4)} ${p(-0.8, 0.12)}Z`} fill={teeth} />}
        </>
      );
      case 'thinking': return <Path d={`M${p(-0.45, 0.12)}Q${p(0.1, -0.24)} ${p(0.7, 0.08)}`} {...line} />;
      case 'smug': return <Path d={`M${p(-0.85, 0.1)}Q${p(0.2, 0.5)} ${p(1, -0.32)}M${p(1, -0.32)}L${p(1.14, -0.1)}`} {...line} />;
      case 'shocked': return <Path d={`M${p(0, -0.42)}C${p(0.52, -0.42)} ${p(0.5, 0.7)} ${p(0, 0.7)}C${p(-0.5, 0.7)} ${p(-0.52, -0.42)} ${p(0, -0.42)}Z`} {...line} fill={inside} />;
      case 'sad': return <Path d={`M${p(-0.8, 0.34)}Q${p(0, -0.5)} ${p(0.8, 0.3)}`} {...line} />;
      case 'proud': return <Path d={`M${p(-0.95, -0.12)}Q${p(0.05, 0.58)} ${p(0.95, -0.2)}`} {...line} />;
      case 'determined': return teeth
        ? (
          <>
            <Path d={`M${p(-0.95, -0.2)}H${n(x + w * 0.95)}L${p(0.86, 0.36)}H${n(x - w * 0.86)}Z`} {...line} strokeWidth={w * weight * 0.8} fill={teeth} />
            <Path d={`M${p(-0.45, -0.2)}V${n(y + w * 0.36)}M${p(0, -0.2)}V${n(y + w * 0.36)}M${p(0.45, -0.2)}V${n(y + w * 0.36)}`} stroke={inside} strokeWidth={w * 0.09} fill="none" />
          </>
        )
        : <Path d={`M${p(-0.8, 0.16)}L${p(0.8, 0.02)}`} {...line} />;
    }
  };
  return <Ink frame={[x - w * 1.5, y - w, w * 3, w * 2.4]}>{art()}</Ink>;
});
