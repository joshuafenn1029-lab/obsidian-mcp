import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from '../../theme';
import { mix, veil } from '../kit/ink';

const NUMERALS = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const STROKES: Record<string, { width: number; lines: [number, number, number, number][] }> = {
  I: { width: 4.5, lines: [[2.2, 0, 2.2, 14]] },
  V: {
    width: 10,
    lines: [
      [0.5, 0, 5, 14],
      [5, 14, 9.5, 0],
    ],
  },
  X: {
    width: 10,
    lines: [
      [0.5, 0, 9.5, 14],
      [9.5, 0, 0.5, 14],
    ],
  },
};

/** All twelve numerals as one path, each turned to face the centre of a 200 x 200 dial. */
const NUMERAL_PATH = NUMERALS.map((text, hour) => {
  const total = [...text].reduce((sum, c) => sum + STROKES[c]!.width, 0);
  const angle = (hour * Math.PI) / 6;
  const place = (x: number, y: number): string => {
    const px = x - total / 2;
    const py = y - 78;
    return `${(100 + px * Math.cos(angle) - py * Math.sin(angle)).toFixed(1)} ${(100 + px * Math.sin(angle) + py * Math.cos(angle)).toFixed(1)}`;
  };
  let x = 0;
  let d = '';
  for (const c of text) {
    const glyph = STROKES[c]!;
    for (const [x1, y1, x2, y2] of glyph.lines) d += `M${place(x + x1, y1)}L${place(x + x2, y2)}`;
    x += glyph.width;
  }
  return d;
}).join('');

const HOUR_HAND = 'M100 112 L96.500 100 L97.500 72 C93 68 93 61 100 52 C107 61 107 68 102.500 72 L103.500 100 Z';
const MINUTE_HAND = 'M100 118 L97.200 100 L98.400 44 L95.500 38 L100 22 L104.500 38 L101.600 44 L102.800 100 Z';

const around = (radius: number, marks: number, thickness: number) => {
  const gap = (2 * Math.PI * radius) / marks;
  return { r: radius, strokeDasharray: [thickness, gap - thickness], strokeDashoffset: thickness / 2 };
};

export interface ClockProps {
  size: number;
  /** One of the two is lit, the other is dark. */
  lit: boolean;
  /** Tints the light with the hour of the world. */
  accent: string;
  /** Degrees. */
  hour: number;
  minute: number;
  /** Only once the sealed move has been played. */
  running?: boolean;
}

/** One of the two stopped clocks that hang in the sky like moons. */
export const Clock = memo(function Clock({ size, lit, accent, hour, minute, running = false }: ClockProps) {
  const ink = lit ? mix(color.bone, accent, 0.25) : color.bone;
  const line = veil(ink, lit ? 0.62 : 0.17);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={styles.layer}>
        <Circle cx={100} cy={100} r={97} fill={lit ? veil(ink, 0.17) : veil(color.lampblack, 0.3)} />
        <Circle cx={100} cy={100} r={56} fill={lit ? veil(ink, 0.07) : 'none'} />
        <Circle cx={100} cy={100} r={97} stroke={line} strokeWidth={2.4} fill="none" />
        <Circle cx={100} cy={100} r={90} stroke={line} strokeWidth={0.9} fill="none" />
        <Circle cx={100} cy={100} {...around(86.5, 60, 1)} stroke={line} strokeWidth={5} fill="none" transform="rotate(-90 100 100)" />
        <Circle cx={100} cy={100} r={56} stroke={line} strokeWidth={0.9} fill="none" />
        <Circle cx={100} cy={100} {...around(50, 48, 0.7)} stroke={line} strokeWidth={9} fill="none" transform="rotate(-90 100 100)" />
        <Path d={NUMERAL_PATH} stroke={line} strokeWidth={2.1} strokeLinecap="round" fill="none" />
        {lit ? <Path d="M93 5 L93 15 L83 11 Z" fill={veil(color.waxBright, 0.75)} /> : null}
      </Svg>
      <Hand d={HOUR_HAND} size={size} angle={hour} fill={veil(ink, lit ? 0.8 : 0.2)} turn={running ? '720s' : undefined} />
      <Hand d={MINUTE_HAND} size={size} angle={minute} fill={veil(ink, lit ? 0.8 : 0.2)} turn={running ? '60s' : undefined} />
    </View>
  );
});

function Hand({ d, size, angle, fill, turn }: { d: string; size: number; angle: number; fill: string; turn?: `${number}s` }) {
  const hand = (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Path d={d} fill={fill} />
    </Svg>
  );
  if (!turn) return <View style={[styles.layer, { transform: [{ rotate: `${angle}deg` }] }]}>{hand}</View>;
  return (
    <Animated.View
      style={[
        styles.layer,
        {
          animationName: { from: { transform: [{ rotate: `${angle}deg` }] }, to: { transform: [{ rotate: `${angle + 360}deg` }] } },
          animationDuration: turn,
          animationIterationCount: 'infinite',
          animationTimingFunction: 'linear',
        },
      ]}
    >
      {hand}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } });
