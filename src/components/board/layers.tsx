/** Everything on the board that is not a piece, a finger or an arrow. */
import { memo, useEffect, useId, useRef, useState, type PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { Icon, Txt, color, type IconName } from '../../theme';
import type { BoardTheme } from '../../types/cosmetics';
import type { MarkColor } from '../../types/lesson';
import { INK } from './arrows';
import { colOf, isLightSquare, rowOf, squareName } from './geometry';
import type { Verdict } from './types';

interface Place {
  square: number;
  cell: number;
  flipped: boolean;
}

/** Puts its children on a square. */
function On({ square, cell, flipped, style, children }: PropsWithChildren<Place & { style?: ViewStyle }>) {
  return (
    <View pointerEvents="none" style={[styles.on, { left: colOf(square, flipped) * cell, top: rowOf(square, flipped) * cell, width: cell, height: cell }, style]}>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- the board itself

/** All the dark squares in one path, with the engraver's diagonal hatching in another. */
function darkSquares(): { fill: string; hatching: string } {
  let fill = '';
  let hatching = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if ((row + col) % 2 === 0) continue;
      const x = col * 10;
      const y = row * 10;
      fill += `M${x} ${y}h10v10h-10z`;
      for (let i = 2.5; i < 20; i += 2.5) {
        hatching += i <= 10 ? `M${x} ${y + i}l${i} ${-i}` : `M${x + i - 10} ${y + 10}l${20 - i} ${i - 20}`;
      }
    }
  }
  return { fill, hatching };
}
const DARK = darkSquares();

export const Squares = memo(function Squares({ theme, board }: { theme: BoardTheme; board: number }) {
  return (
    <Svg width={board} height={board} viewBox="0 0 80 80" style={[StyleSheet.absoluteFill, { backgroundColor: theme.light }]} pointerEvents="none">
      <Path d={DARK.fill} fill={theme.dark} />
      <Path d={DARK.hatching} stroke={theme.light} strokeOpacity={0.13} strokeWidth={0.28} fill="none" />
    </Svg>
  );
});

export const Coordinates = memo(function Coordinates({ theme, cell, flipped }: { theme: BoardTheme; cell: number; flipped: boolean }) {
  const text = { fontSize: Math.max(9, cell * 0.23), lineHeight: Math.max(11, cell * 0.27) };
  const edge = Array.from({ length: 8 }, (_, i) => i);
  const files = edge.map((file) => (flipped ? 56 + file : file));
  const ranks = edge.map((rank) => rank * 8 + (flipped ? 7 : 0));
  const tint = (square: number) => (isLightSquare(square) ? theme.onLight : theme.onDark);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {files.map((square) => (
        <On key={`f${square}`} square={square} cell={cell} flipped={flipped}>
          <Txt variant="small" allowFontScaling={false} tint={tint(square)} style={[styles.file, text]}>{squareName(square)[0]}</Txt>
        </On>
      ))}
      {ranks.map((square) => (
        <On key={`r${square}`} square={square} cell={cell} flipped={flipped}>
          <Txt variant="small" allowFontScaling={false} tint={tint(square)} style={[styles.rank, text]}>{squareName(square)[1]}</Txt>
        </On>
      ))}
    </View>
  );
});

// ---------------------------------------------------------------- paint on squares

/** A flat wash of colour, for the last move and the piece in hand. */
export const Tint = memo(function Tint({ tint, opacity, ...place }: Place & { tint: string; opacity: number }) {
  return <On {...place} style={{ backgroundColor: tint, opacity }} />;
});

/** A teaching mark: a wash with a bright edge, so the four colours differ on any board. */
export const Mark = memo(function Mark({ ink, ...place }: Place & { ink: MarkColor }) {
  const { fill, edge } = INK[ink];
  const width = Math.max(2, place.cell * 0.06);
  return (
    <On {...place}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill, opacity: 0.55 }]} />
      <View style={[StyleSheet.absoluteFill, { borderColor: edge, borderWidth: width }]} />
    </On>
  );
});

export const Selected = memo(function Selected(place: Place) {
  return (
    <On {...place}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color.lantern, opacity: 0.4 }]} />
      <View style={[styles.inset, { borderColor: color.lanternGlow, borderWidth: Math.max(3, place.cell * 0.08) }]} />
    </On>
  );
});

const VERDICTS: Record<Verdict, { fill: string; edge: string; icon: IconName; dashed?: boolean }> = {
  right: { fill: color.verdigris, edge: color.verdigrisBright, icon: 'check' },
  wrong: { fill: color.wax, edge: color.waxBright, icon: 'x' },
  missed: { fill: color.lanternDeep, edge: color.lanternGlow, icon: 'eye', dashed: true },
};

export const Judged = memo(function Judged({ verdict, ...place }: Place & { verdict: Verdict }) {
  const { fill, edge, dashed } = VERDICTS[verdict];
  return (
    <On {...place}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill, opacity: dashed ? 0.3 : 0.6 }]} />
      <View style={[styles.inset, { borderColor: edge, borderWidth: Math.max(2, place.cell * 0.06), borderStyle: dashed ? 'dashed' : 'solid' }]} />
    </On>
  );
});

/** The word for a verdict, as an icon, so that colour never stands alone. */
export const Badge = memo(function Badge({ verdict, ...place }: Place & { verdict: Verdict }) {
  const { fill, edge, icon } = VERDICTS[verdict];
  const size = Math.max(17, place.cell * 0.42);
  return (
    <On {...place}>
      <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: fill, borderColor: edge }]}>
        <Icon name={icon} size={size * 0.66} color={color.bone} strokeWidth={3.5} />
      </View>
    </On>
  );
});

// ---------------------------------------------------------------- light

const LIGHTS = {
  /** A hint: lantern light, with an edge so it never passes for a last-move wash. */
  hint: { core: color.lanternGlow, rim: color.lanternGlow, fade: 0.12, ring: color.lantern },
  /** A king in check. */
  alarm: { core: color.waxBright, rim: color.wax, fade: 0.5, ring: undefined },
} as const;

/** A pool of light on one square. Breathes slowly, or holds still when things should be calm. */
export const Glow = memo(function Glow({ light, calm, ...place }: Place & { light: keyof typeof LIGHTS; calm: boolean }) {
  const { core, rim, fade, ring } = LIGHTS[light];
  const id = `glow${useId().replace(/\W/g, '')}`;
  const breath = useSharedValue(1);
  useEffect(() => {
    breath.value = calm ? 1 : withRepeat(withTiming(0.55, { duration: 1150, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breath);
  }, [breath, calm]);
  const style = useAnimatedStyle(() => ({ opacity: breath.value }));
  return (
    <On {...place}>
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <Svg width={place.cell} height={place.cell} viewBox="0 0 10 10">
          <Defs>
            <RadialGradient id={id} cx="50%" cy="50%" r="62%">
              <Stop offset="0" stopColor={core} stopOpacity={0.95} />
              <Stop offset="0.55" stopColor={rim} stopOpacity={0.6 + fade * 0.6} />
              <Stop offset="1" stopColor={rim} stopOpacity={fade} />
            </RadialGradient>
          </Defs>
          <Path d="M0 0h10v10H0z" fill={`url(#${id})`} />
        </Svg>
        {ring && <View style={[styles.inset, { borderColor: ring, borderWidth: Math.max(2.5, place.cell * 0.07) }]} />}
      </Animated.View>
    </On>
  );
});

// ---------------------------------------------------------------- where a piece may go

/** A dot on an empty square, a ring around something that can be taken. Dark with a pale rim, to show on any theme. */
export const Target = memo(function Target({ capture, ...place }: Place & { capture: boolean }) {
  const size = place.cell * (capture ? 0.94 : 0.32);
  return (
    <On {...place} style={styles.middle}>
      <View
        style={[
          styles.target,
          { width: size, height: size, borderRadius: size / 2 },
          capture ? { borderWidth: Math.max(3, place.cell * 0.09), borderColor: color.lampblack, opacity: 0.55 } : styles.dot,
        ]}
      />
    </On>
  );
});

/** The square under a dragged piece. The halo is wider than a fingertip, or nobody would ever see it. */
export const Reticle = memo(function Reticle({ hover, ready, cell, flipped }: { hover: SharedValue<number>; ready: SharedValue<boolean>; cell: number; flipped: boolean }) {
  const place = useAnimatedStyle(() => {
    const square = hover.value;
    const at = square < 0 ? 0 : square;
    return {
      opacity: square < 0 ? 0 : ready.value ? 1 : 0.4,
      transform: [{ translateX: colOf(at, flipped) * cell }, { translateY: rowOf(at, flipped) * cell }],
    };
  });
  const halo = cell * 2.2;
  return (
    <Animated.View pointerEvents="none" style={[styles.on, { width: cell, height: cell }, place]}>
      <View style={[styles.halo, { width: halo, height: halo, borderRadius: halo / 2, left: (cell - halo) / 2, top: (cell - halo) / 2 }]} />
      <View style={[StyleSheet.absoluteFill, styles.aim, { borderWidth: Math.max(2, cell * 0.07) }]} />
    </Animated.View>
  );
});

// ---------------------------------------------------------------- stars to collect

const STAR = 'M50 9l12.500 26.500 29 3.700-21.300 20 5.500 28.800L50 73.800 24.300 88l5.500-28.800L8.500 39.200l29-3.700z';

function Star({ square, cell, flipped, small, taken }: Place & { small: boolean; taken: boolean }) {
  const burst = useSharedValue(0);
  useEffect(() => {
    burst.value = withTiming(taken ? 1 : 0, { duration: 260, easing: Easing.out(Easing.quad) });
  }, [burst, taken]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - burst.value, transform: [{ scale: 1 + burst.value * 0.9 }] }));
  const size = cell * (small ? 0.46 : 0.74);
  return (
    <On square={square} cell={cell} flipped={flipped} style={small ? styles.corner : styles.middle}>
      <Animated.View style={style}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Path d={STAR} fill={color.lantern} stroke={color.lampblack} strokeWidth={7} strokeLinejoin="round" />
          <Circle cx={41} cy={42} r={5} fill={color.lanternGlow} />
        </Svg>
      </Animated.View>
    </On>
  );
}

/** Stars shrink to a corner when something is standing on them. One that has just been collected bursts first. */
export function Stars({ stars, occupied, cell, flipped }: { stars: number[]; occupied: ReadonlySet<number>; cell: number; flipped: boolean }) {
  const [taken, setTaken] = useState<number[]>([]);
  const before = useRef(stars);
  const key = stars.join();
  useEffect(() => {
    const gone = before.current.filter((square) => !stars.includes(square));
    before.current = stars;
    if (!gone.length) return;
    setTaken(gone);
    const timer = setTimeout(() => setTaken([]), 280);
    return () => clearTimeout(timer);
    // `key` stands for the contents of `stars`, which may be a new array on every render.
  }, [key]);
  const all = [...stars, ...taken.filter((square) => !stars.includes(square))];
  return all.map((square) => (
    <Star key={square} square={square} cell={cell} flipped={flipped} small={occupied.has(square) && stars.includes(square)} taken={!stars.includes(square)} />
  ));
}

const styles = StyleSheet.create({
  on: { position: 'absolute' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  corner: { alignItems: 'flex-end', justifyContent: 'flex-start' },
  inset: { position: 'absolute', top: 1, right: 1, bottom: 1, left: 1, borderRadius: 3 },
  file: { position: 'absolute', right: 2, bottom: 0 },
  rank: { position: 'absolute', left: 2, top: 1 },
  target: { position: 'absolute' },
  dot: { backgroundColor: color.lampblack, borderColor: color.bone, borderWidth: 1, opacity: 0.55 },
  halo: { position: 'absolute', backgroundColor: color.bone, opacity: 0.22 },
  aim: { borderColor: color.bone, backgroundColor: 'rgba(242, 169, 59, 0.45)' },
  badge: { position: 'absolute', right: -3, top: -3, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
