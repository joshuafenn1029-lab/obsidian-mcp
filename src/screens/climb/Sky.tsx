import { LinearGradient } from 'expo-linear-gradient';
import type { PieceSymbol } from 'chess.js';
import { memo, useMemo, type ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Glow, mix } from '../../components';
import { STOPPED } from '../../components/scenery/Backdrop';
import { Clock, FarScenery, Mist, Ruin } from '../../components/scenery';
import { WORLDS, WORLD_ORDER, color, type WorldTheme } from '../../theme';
import type { Climb } from './path';
import { useAround } from './useAround';

/** How fast each layer moves compared with the path. */
const SKY = 0.5;
const NEAR = 0.74;

interface Giant {
  piece: PieceSymbol;
  /** Along its world, 0 at the bottom to 1 at the top. */
  at: number;
  side: 'left' | 'right';
  /** Height, in screen widths. */
  tall: number;
  /** Pushed out past the edge: far ones in screen widths, near ones in their own. */
  out: number;
  lean: number;
}

const FAR_GIANTS: Giant[][] = [
  [
    { piece: 'r', at: 0.1, side: 'right', tall: 0.72, out: -0.02, lean: 5 },
    { piece: 'p', at: 0.5, side: 'left', tall: 0.6, out: 0, lean: -8 },
    { piece: 'b', at: 0.86, side: 'right', tall: 0.7, out: 0.04, lean: 9 },
  ],
  [
    { piece: 'n', at: 0.12, side: 'left', tall: 0.76, out: 0.02, lean: -6 },
    { piece: 'q', at: 0.5, side: 'right', tall: 0.72, out: -0.02, lean: 7 },
    { piece: 'p', at: 0.88, side: 'left', tall: 0.56, out: -0.04, lean: -10 },
  ],
  [
    { piece: 'b', at: 0.12, side: 'right', tall: 0.78, out: 0, lean: 6 },
    { piece: 'n', at: 0.52, side: 'left', tall: 0.7, out: 0.04, lean: -7 },
    { piece: 'q', at: 0.88, side: 'right', tall: 0.66, out: 0, lean: 9 },
  ],
  [
    { piece: 'q', at: 0.1, side: 'left', tall: 0.72, out: 0, lean: -5 },
    { piece: 'r', at: 0.5, side: 'right', tall: 0.68, out: 0, lean: 6 },
    { piece: 'k', at: 0.86, side: 'left', tall: 0.86, out: 0.02, lean: -4 },
  ],
];

const NEAR_GIANTS: Giant[][] = [
  [
    { piece: 'r', at: 0.24, side: 'left', tall: 1.15, out: 0.42, lean: 9 },
    { piece: 'n', at: 0.68, side: 'right', tall: 1.1, out: 0.42, lean: -8 },
  ],
  [
    { piece: 'n', at: 0.3, side: 'right', tall: 1.2, out: 0.4, lean: -7 },
    { piece: 'r', at: 0.74, side: 'left', tall: 1.1, out: 0.42, lean: 8 },
  ],
  [
    { piece: 'b', at: 0.28, side: 'left', tall: 1.2, out: 0.38, lean: 8 },
    { piece: 'q', at: 0.72, side: 'right', tall: 1.15, out: 0.42, lean: -9 },
  ],
  [
    { piece: 'k', at: 0.26, side: 'right', tall: 1.2, out: 0.4, lean: -6 },
    { piece: 'p', at: 0.66, side: 'left', tall: 0.8, out: 0.2, lean: 7 },
  ],
];

interface Span {
  world: number;
  theme: WorldTheme;
  /** In the layer's own coordinates. */
  top: number;
  bottom: number;
}

/** Something on a layer, and where. The element is made once, so showing it again costs nothing. */
interface Piece {
  top: number;
  bottom: number;
  node: ReactElement;
}

/** Where each world lies on a layer that moves at `speed`. */
function spansFor(climb: Climb, screen: number, speed: number): Span[] {
  const onLayer = (y: number) => (y - screen / 2) * speed + screen / 2;
  return WORLD_ORDER.map((id, world) => {
    const first = climb.spots[world * 25]!;
    const last = climb.spots[world * 25 + 24]!;
    return { world, theme: WORLDS[id], top: onLayer(last.y), bottom: onLayer(first.y) };
  });
}

/** The sky itself: one long evening, cut into a gradient per world. */
function airs(spans: Span[], screen: number): Piece[] {
  return spans.map((span, i) => {
    const above = spans[i + 1];
    const top = above ? above.bottom : -screen * 0.3;
    const bottom = i === 0 ? span.bottom + screen : span.bottom;
    const tall = bottom - top;
    const at = (y: number) => (y - top) / tall;
    const { sky } = span.theme;
    return {
      top,
      bottom,
      node: (
        <LinearGradient
          key={span.world}
          colors={[above ? above.theme.sky[2] : mix(sky[0], '#FFF1CF', 0.35), sky[0], sky[1], sky[2], sky[2]]}
          locations={[0, Math.max(0.02, at(span.top)), at(span.top * 0.55 + span.bottom * 0.45), Math.min(0.98, at(span.bottom - 1)), 1]}
          style={[styles.free, { top, height: tall + 1, left: 0, right: 0 }]}
        />
      ),
    };
  });
}

function farPieces(spans: Span[], width: number, unit: number, still: boolean): Piece[] {
  return spans.flatMap(({ world, theme, top, bottom }) => {
    const tall = bottom - top;
    const strip = 270 * unit;
    const [farInk, nearInk] = theme.ruins;
    const walls = [-0.12, 0.5].map((at, i): Piece => {
      const base = bottom - tall * at;
      return {
        top: base - strip,
        bottom: base,
        node: (
          <View key={`${world}-wall-${i}`} style={[styles.free, { top: base - strip, left: 0, right: 0, height: strip, opacity: i ? 0.6 : 0.85 }]}>
            <FarScenery world={WORLD_ORDER[world]!} width={width} height={strip} />
          </View>
        ),
      };
    });
    const giants = FAR_GIANTS[world]!.map((giant, i): Piece => {
      const size = giant.tall * width * (width > 600 ? 0.62 : 1);
      const base = bottom - tall * giant.at + 30;
      return {
        top: base - size,
        bottom: base + 60,
        node: (
          <View key={`${world}-far-${i}`} style={[styles.free, { top: base - size, left: 0, right: 0, height: size + 60 }]}>
            <Ruin
              piece={giant.piece}
              height={size}
              fill={mix(farInk, nearInk, i * 0.18)}
              rim={mix(farInk, theme.accent, 0.48)}
              ink={mix(farInk, nearInk, 0.7)}
              lean={giant.lean}
              mirrored={giant.side === 'left'}
              buried={0.34}
              style={[styles.free, { top: 0, [giant.side]: -giant.out * width }]}
            />
            <Mist
              seed={world * 7 + i}
              width={width}
              height={86 * unit}
              tint={mix(theme.sky[1], theme.accent, 0.24)}
              opacity={0.34}
              drift={24 + i * 4}
              still={still}
              floating
              style={styles.ground}
            />
          </View>
        ),
      };
    });
    return [...walls, ...giants];
  });
}

function nearPieces(spans: Span[], width: number, unit: number, still: boolean): Piece[] {
  return spans.flatMap(({ world, theme, top, bottom }) =>
    NEAR_GIANTS[world]!.map((giant, i): Piece => {
      const size = giant.tall * width * (width > 600 ? 0.62 : 1);
      const base = bottom - (bottom - top) * giant.at;
      const ink = mix(theme.ruins[1], theme.sky[2], 0.3);
      return {
        top: base - size,
        bottom: base + 70,
        node: (
          <View key={`${world}-near-${i}`} style={[styles.free, { top: base - size, left: 0, right: 0, height: size + 70 }]}>
            <Ruin
              piece={giant.piece}
              height={size}
              fill={ink}
              rim={mix(ink, theme.accent, 0.5)}
              ink={mix(ink, color.lampblack, 0.7)}
              lean={giant.lean}
              mirrored={giant.side === 'right'}
              buried={0.3}
              style={[styles.free, { top: 0, [giant.side]: -giant.out * size * 0.72 }]}
            />
            <Mist
              seed={world * 5 + i + 40}
              width={width}
              height={120 * unit}
              tint={mix(theme.sky[2], theme.accent, 0.13)}
              opacity={0.5}
              drift={18 + i * 3}
              still={still}
              floating
              style={styles.ground}
            />
          </View>
        ),
      };
    }),
  );
}

export interface SkyProps {
  climb: Climb;
  scroll: SharedValue<number>;
  /** Where the map is scrolled to when it opens. */
  start: number;
  screen: number;
  running: boolean;
  /** Nobody is looking. */
  still: boolean;
}

/** Everything behind the path. Each layer is one view moving at its own speed; only what is near the screen exists. */
export const Sky = memo(function Sky({ climb, scroll, start, screen, running, still }: SkyProps) {
  const { width, height } = climb;
  const around = useAround(scroll, start);
  const unit = Math.min(1.45, Math.max(0.9, width / 390));
  const spans = useMemo(() => spansFor(climb, screen, SKY), [climb, screen]);
  const air = useMemo(() => airs(spans, screen), [spans, screen]);
  const far = useMemo(() => farPieces(spans, width, unit, still), [spans, width, unit, still]);
  const near = useMemo(() => nearPieces(spansFor(climb, screen, NEAR), width, unit, still), [climb, screen, width, unit, still]);
  const range = Math.max(1, height - screen);

  const airMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * SKY }] }));
  const farMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * SKY }] }));
  const nearMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * NEAR }] }));
  const hanging = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(scroll.get(), [0, range], [70, -20]) }] }));

  const seen = (pieces: Piece[], speed: number) => pieces.filter(({ top, bottom }) => bottom > around * speed - screen * 0.4 && top < around * speed + screen * 1.4).map(({ node }) => node);

  const looking = spans.findIndex((span) => around * SKY + screen / 2 >= span.top);
  const accent = spans[looking === -1 ? spans.length - 1 : looking]!.theme.accent;

  return (
    <View pointerEvents="none" style={styles.cover} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.layer, airMoves]}>{seen(air, SKY)}</Animated.View>
      <Animated.View style={[styles.cover, hanging]}>
        <Clocks unit={unit} screen={screen} accent={accent} running={running} />
      </Animated.View>
      <Animated.View style={[styles.layer, farMoves]}>{seen(far, SKY)}</Animated.View>
      <Animated.View style={[styles.layer, nearMoves]}>{seen(near, NEAR)}</Animated.View>
    </View>
  );
});

const Clocks = memo(function Clocks({ unit, screen, accent, running }: { unit: number; screen: number; accent: string; running: boolean }) {
  const size = 218 * unit;
  return (
    <>
      <Glow width={size * 2} tint={accent} strength={0.28} style={[styles.free, { top: screen * 0.11 - size * 0.5, right: -size * 0.78 }]} />
      <View style={[styles.free, { top: screen * 0.11, right: -size * 0.28 }]}>
        <Clock size={size} lit accent={accent} {...STOPPED.lit} running={running} />
      </View>
      <View style={[styles.free, { top: screen * 0.36, left: -size * 0.24 }]}>
        <Clock size={size * 0.74} lit={false} accent={accent} {...STOPPED.dark} running={running} />
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, height: 0 },
  free: { position: 'absolute' },
  ground: { bottom: 0 },
});
