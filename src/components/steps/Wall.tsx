import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Portrait, Speech } from '../../coach';
import { useCalm } from '../../progression';
import { Txt, color, radius, space } from '../../theme';
import type { Mood } from '../../types/lesson';
import { dice } from '../kit/dice';
import { mix, veil } from '../kit/ink';
import { COVER } from '../kit/layout';

const CHALK = '#DEDCD0';
/** The wall when nobody says which world it belongs to. */
export const STONE = mix(color.soot, color.lampblack, 0.35);

const COURSE = 34;
const WIDE = 560;
const TALL = 408;

/** Joints between the stones, as one path. */
const JOINTS = (() => {
  const roll = dice(64);
  let d = '';
  for (let row = 0; row * COURSE < TALL; row++) {
    const y = row * COURSE;
    d += `M0 ${y}H${WIDE}`;
    for (let x = row % 2 ? 40 : 84; x < WIDE; x += roll(62, 104)) d += `M${x.toFixed(0)} ${y}v${COURSE}`;
  }
  return d;
})();

/** What earlier pawns scratched here while they were thinking. */
const DOODLES = [
  'M8 6v18M14 5v19M20 6v18M26 5v19M4 20L31 9M42 6v18M48 5v19M54 6v18',
  'M18 6a6 6 0 1 1-.1 0M12 19h12M14 19c0 6-3 8-5 13h18c-2-5-5-7-5-13M34 12l9 9M43 12l-9 9',
  'M8 6v20h16M18 20l7 6-7 6M40 26l-3-16 8 7 5-10 5 10 8-7-3 16z',
  'M6 6h26v26H6zM19 6v26M6 19h26M8 8l9 9M17 8l-9 9M21 21l9 9M30 21l-9 9',
];

/** Whoever wrote the note signed it: a pawn, and five more strokes on the count. */
const SIGNATURE = 'M9 3.500a4 4 0 1 1-.1 0M4.500 12.500h9.500M6.500 13c0 4-2 6-3.500 10h13c-1.500-4-3.500-6-3.500-10M24 9v13M29 8v14M34 9v13M39 8v14M21 19L43 11';

interface WallProps {
  /** Gives each step its own scratches. */
  seed: number;
  hints: string[];
  shown: number;
  /** Something the coach is saying right now. */
  say: string | null;
  mood: Mood;
  stone?: string;
  coachAway?: boolean;
}

/** The stone under the board. The coach stands here, and the first hint is already written on it in chalk. */
export const Wall = memo(function Wall({ seed, hints, shown, say, mood, stone = STONE, coachAway = false }: WallProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const measure = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((old) => (Math.abs(old.width - width) < 1 && Math.abs(old.height - height) < 1 ? old : { width, height }));
  };
  const roomy = size.height >= 112;
  const coach = Math.min(150, size.height - 14);
  const note = !say && shown === 1 ? hints[0] : undefined;
  const spoken = say ?? (shown > 1 ? hints[shown - 1] : undefined);

  return (
    <View style={[styles.wall, { backgroundColor: stone }, !roomy && (note || spoken) ? styles.tight : null]} onLayout={measure}>
      <Svg width={WIDE} height={TALL} style={styles.stones} pointerEvents="none">
        <Path d={JOINTS} stroke={veil(color.hairline, 0.33)} strokeWidth={1} fill="none" />
        {note || spoken ? null : (
          <Path
            d={DOODLES[seed % DOODLES.length]!}
            stroke={CHALK}
            strokeWidth={1.8}
            strokeLinecap="round"
            fill="none"
            opacity={0.2}
            transform={`translate(${Math.max(150, size.width - 96)} 22)`}
          />
        )}
      </Svg>
      {roomy && !coachAway ? (
        <View style={styles.coach} pointerEvents="none">
          <Portrait who="coach" mood={mood} size={coach} talking={spoken !== undefined} />
        </View>
      ) : null}
      <View style={[styles.words, roomy ? { paddingLeft: coach * 0.82 + space.m } : null]}>
        {spoken ? (
          <Animated.View key={spoken} entering={FadeInDown.duration(180)}>
            <Speech text={spoken} who="coach" mood={mood} portrait={false} />
          </Animated.View>
        ) : null}
        {note ? <ChalkNote text={note} place="wall" stone={stone} /> : null}
      </View>
    </View>
  );
});

/** A note some earlier pawn left on the stone. It appears stroke by stroke, a little crooked, with the grain showing through. */
export function ChalkNote({ text, place, stone = STONE }: { text: string; place: 'wall' | 'floor'; stone?: string }) {
  const calm = useCalm();
  const [written, setWritten] = useState(calm ? text.length : 0);
  useEffect(() => {
    if (calm) return;
    const timer = setInterval(
      () =>
        setWritten((n) => {
          if (n >= text.length) clearInterval(timer);
          return Math.min(text.length, n + 2);
        }),
      26,
    );
    return () => clearInterval(timer);
  }, [text, calm]);
  const grain = useMemo(() => {
    const roll = dice(text.length + 7);
    let d = '';
    for (let i = 0; i < 46; i++) {
      const x = roll(-20, 420);
      const y = roll(-10, 150);
      d += `M${x.toFixed(0)} ${y.toFixed(0)}l${roll(14, 46).toFixed(0)} ${roll(-16, -5).toFixed(0)}`;
    }
    return d;
  }, [text]);
  return (
    <View accessible accessibilityLabel={`Chalk note on the ${place}: ${text}`} accessibilityLiveRegion="polite" style={[styles.note, place === 'floor' ? styles.underfoot : null]}>
      <Txt variant="story" tint={CHALK}>
        {text.slice(0, written)}
        <Text style={styles.unwritten}>{text.slice(written)}</Text>
      </Txt>
      <Svg width={46} height={26} viewBox="0 0 46 26" style={[styles.signature, { opacity: written >= text.length ? 0.8 : 0 }]}>
        <Path d={SIGNATURE} stroke={CHALK} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <Svg style={styles.grain} width="100%" height="100%" pointerEvents="none">
        <Path d={grain} stroke={stone} strokeWidth={1.1} opacity={0.85} fill="none" />
      </Svg>
    </View>
  );
}

/** The stone a note is written on when there is no wall: the floor in front of a boss. */
export function ChalkFloor({ text }: { text: string }) {
  return (
    <View style={styles.floor}>
      <Svg width={WIDE} height={TALL} style={styles.stones} pointerEvents="none">
        <Path d={JOINTS} stroke={veil(color.hairline, 0.33)} strokeWidth={1} fill="none" />
      </Svg>
      <ChalkNote text={text} place="floor" />
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { flex: 1, alignSelf: 'stretch', overflow: 'hidden', borderRadius: radius.s, justifyContent: 'center' },
  floor: { alignSelf: 'stretch', overflow: 'hidden', borderRadius: radius.s, backgroundColor: STONE, paddingHorizontal: space.l, paddingVertical: space.s },
  tight: { paddingVertical: space.s },
  stones: { position: 'absolute', top: 0, left: 0 },
  coach: { position: 'absolute', left: space.s, bottom: 0 },
  words: { paddingHorizontal: space.l, justifyContent: 'center' },
  note: { transform: [{ rotate: '-1.3deg' }] },
  underfoot: { transform: [{ rotate: '0.7deg' }] },
  signature: { alignSelf: 'flex-end', marginTop: 1 },
  unwritten: { color: 'transparent' },
  grain: COVER,
});
