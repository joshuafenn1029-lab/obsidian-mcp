import { LinearGradient } from 'expo-linear-gradient';
import type { PieceSymbol } from 'chess.js';
import { memo, useMemo, type ReactElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Glow, mix } from '../../components';
import {
  Academy, Blades, Breach, Bridge, Colosseum, Crystals, Dawn, FarScenery, Floating, Mist, RedSun, RingedMoon, Root, Ruin, Shaft, Sleeper, Stars, StoneKing,
  TREE_SHAPE, Tombs, Tree, Weather,
} from '../../components/scenery';
import { WORLDS, WORLD_ORDER, color, type WorldTheme } from '../../theme';
import type { Climb } from './path';
import { useAround } from './useAround';

/** How fast each layer moves compared with the path. */
const SKY = 0.5;
const NEAR = 0.74;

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

/* ---------------------------------------------------------------- landmarks */

/** What a landmark is made with. */
interface Brush {
  width: number;
  /** One screen width, or a little less on a tablet. */
  wide: number;
  unit: number;
  theme: WorldTheme;
  /** The far and the near silhouettes of this world. */
  far: string;
  near: string;
  still: boolean;
}

/** Something large that stands beside the path. */
interface Landmark {
  /** Along its world, 0 at the bottom to 1 at the top: where its foot is. */
  at: number;
  /** Height of its box, in screen widths. */
  tall: number;
  /** Mist round its feet. */
  mist?: number;
  draw: (brush: Brush, height: number) => ReactNode;
}

/** A chess piece the size of a cathedral. `out` pushes it past the edge, in screen widths. */
const ruin = (piece: PieceSymbol, side: 'left' | 'right', out: number, lean: number, near = false): Landmark['draw'] => ({ wide, theme, far, near: dark }, height) => {
  const ink = near ? mix(dark, theme.sky[2], 0.3) : mix(far, dark, 0.14);
  return (
    <Ruin
      piece={piece} height={height} fill={ink} rim={mix(ink, theme.accent, 0.5)} ink={near ? mix(ink, color.lampblack, 0.7) : mix(far, dark, 0.7)}
      lean={lean} mirrored={side === (near ? 'right' : 'left')} buried={0.32} style={[styles.free, { top: 0, [side]: -out * wide }]}
    />
  );
};

const root = (kind: 0 | 1 | 2, side: 'left' | 'right', out: number, near = false): Landmark['draw'] => ({ wide, theme, far, near: dark }, height) => {
  const bark = mix('#6E7A66', far, near ? 0.5 : 0.72);
  return <Root kind={kind} height={height} fill={near ? mix(bark, dark, 0.25) : bark} rim={mix(bark, theme.accent, near ? 0.5 : 0.32)} mirrored={side === 'right'} loose style={[styles.free, { top: 0, [side]: -out * wide }]} />;
};

const field = (seed: number, tall: number, count: number, near = false): Landmark['draw'] => ({ width, unit, theme, far, near: dark }, height) => (
  <Blades
    seed={seed} width={width} height={height} tall={tall * unit} count={Math.round((count * width) / (390 * unit))} fill={near ? mix(dark, theme.sky[2], 0.25) : mix(far, dark, 0.45)}
    rim={mix(near ? dark : far, theme.accent, 0.5)} cloth={mix(color.wax, dark, near ? 0.4 : 0.2)} ground={false} style={[styles.free, { top: 0, left: 0 }]}
  />
);

const king = (side: 'left' | 'right', out: number, lean: number, near = false): Landmark['draw'] => ({ wide, theme, far, near: dark }, height) => (
  <StoneKing height={height} fill={near ? mix(dark, far, 0.18) : mix(far, dark, 0.42)} rim={mix(near ? dark : far, theme.accent, 0.72)} ink={mix(dark, color.lampblack, 0.25)} snow={mix(SNOW, near ? dark : far, near ? 0.42 : 0.3)} lean={lean} buried={0.3} style={[styles.free, { top: 0, [side]: -out * wide }]} />
);

const crystals = (side: 'left' | 'right', out: number): Landmark['draw'] => ({ wide, theme, near: dark }, height) => (
  <>
    <Glow width={height * 2} height={height * 1.5} tint={theme.accent} strength={0.34} style={[styles.free, { top: -height * 0.2, [side]: -out * wide - height * 0.4 }]} />
    <Crystals width={height / 0.84} tint={theme.accent} night={dark} mirrored={side === 'right'} style={[styles.free, { top: 0, [side]: -out * wide }]} />
  </>
);

const SNOW = '#F6E8DC';

/** Behind the path. No two worlds are built from the same things. */
const FAR: Landmark[][] = [
  [
    { at: 0.03, tall: 0.24, draw: ({ wide, theme, far, near }) => <Tombs width={wide * 0.86} fill={mix(near, far, 0.5)} rim={mix(far, theme.accent, 0.5)} ink={near} style={[styles.free, { top: 0, right: -wide * 0.2 }]} /> },
    { at: 0.09, tall: 0.72, mist: 1, draw: ruin('r', 'right', -0.02, 5) },
    { at: 0.36, tall: 0.62, mist: 1, draw: ({ wide, theme, far, near }) => <Sleeper width={wide * 1.02} fill={mix(far, near, 0.3)} rim={mix(far, '#E9F2CF', 0.55)} ink={mix(far, theme.accent, 0.4)} mirrored style={[styles.free, { top: 0, left: -wide * 0.24 }]} /> },
    { at: 0.5, tall: 1.5, draw: root(0, 'right', 0.3) },
    { at: 0.66, tall: 0.24, draw: ({ wide, theme, far, near }) => <Tombs width={wide * 0.86} fill={mix(near, far, 0.5)} rim={mix(far, theme.accent, 0.5)} ink={near} mirrored style={[styles.free, { top: 0, left: -wide * 0.2 }]} /> },
    { at: 0.84, tall: 0.7, mist: 1, draw: ruin('b', 'right', 0.04, 9) },
    { at: 0.9, tall: 1.1, draw: root(1, 'left', 0.2) },
  ],
  [
    { at: 0.02, tall: 0.3, draw: field(5, 56, 9) },
    { at: 0.2, tall: 0.62, mist: 1.2, draw: ({ wide, width, theme, far, near }) => <Colosseum width={wide * 1.24} fill={mix(far, near, 0.4)} rim={mix(far, theme.accent, 0.55)} back={mix(far, theme.sky[0], 0.3)} style={[styles.free, { top: 0, left: (width - wide * 1.24) / 2 + wide * 0.1 }]} /> },
    { at: 0.37, tall: 0.34, draw: field(17, 64, 8) },
    { at: 0.5, tall: 0.72, mist: 1, draw: ruin('q', 'right', -0.02, 7) },
    { at: 0.66, tall: 0.34, draw: field(23, 62, 8) },
    { at: 0.76, tall: 0.62, mist: 1.2, draw: ({ wide, width, theme, far, near }) => <Colosseum width={wide * 1.24} fill={mix(far, near, 0.3)} rim={mix(far, theme.accent, 0.5)} back={mix(far, theme.sky[0], 0.3)} style={[styles.free, { top: 0, left: (width - wide * 1.24) / 2 - wide * 0.3, transform: [{ scaleX: -1 }] }]} /> },
  ],
  [
    { at: 0.1, tall: 0.78, mist: 1, draw: ruin('b', 'right', 0, 6) },
    { at: 0.24, tall: 1.06, draw: ({ wide, theme, far, near }) => <Academy width={wide * 1.2} fill={mix(far, near, 0.42)} rim={mix(far, theme.accent, 0.55)} back={mix(far, theme.sky[0], 0.35)} water={mix(theme.sky[1], theme.sky[2], 0.2)} style={[styles.free, { top: 0, left: -wide * 0.34 }]} /> },
    { at: 0.5, tall: 0.7, mist: 1, draw: ruin('n', 'left', 0.04, -7) },
    { at: 0.72, tall: 0.94, draw: ({ wide, theme, far, near }) => <Academy width={wide * 1.06} fill={mix(far, near, 0.3)} rim={mix(far, theme.accent, 0.5)} back={mix(far, theme.sky[0], 0.35)} water={mix(theme.sky[0], theme.sky[1], 0.5)} style={[styles.free, { top: 0, right: -wide * 0.4 }]} /> },
    { at: 0.92, tall: 0.66, mist: 1, draw: ruin('q', 'left', 0, -8) },
  ],
  [
    { at: 0.06, tall: 0.8, mist: 1, draw: king('left', 0.06, -3) },
    { at: 0.3, tall: 0.66, draw: ({ wide, theme, far, near }) => <Bridge width={wide * 0.96} fill={mix(far, near, 0.35)} rim={mix(far, theme.accent, 0.65)} snow={SNOW} style={[styles.free, { top: 0, right: -wide * 0.22 }]} /> },
    { at: 0.46, tall: 0.74, mist: 1, draw: king('right', 0.02, 3) },
    { at: 0.66, tall: 0.66, draw: ({ wide, theme, far, near }) => <Bridge width={wide * 0.96} fill={mix(far, near, 0.25)} rim={mix(far, theme.accent, 0.65)} snow={SNOW} mirrored style={[styles.free, { top: 0, left: -wide * 0.26 }]} /> },
    { at: 0.86, tall: 0.78, mist: 1, draw: ruin('k', 'left', 0.02, -4) },
  ],
];

/** Close by, half off the screen. */
const CLOSE: Landmark[][] = [
  [
    { at: 0.2, tall: 1.1, mist: 1.3, draw: ruin('r', 'left', 0.34, 9, true) },
    { at: 0.38, tall: 1.7, draw: root(1, 'right', 0.36, true) },
    { at: 0.7, tall: 1.9, draw: root(0, 'left', 0.36, true) },
    { at: 0.74, tall: 1.05, mist: 1.3, draw: ruin('n', 'right', 0.34, -8, true) },
  ],
  [
    { at: 0.14, tall: 0.62, draw: field(41, 150, 3, true) },
    { at: 0.32, tall: 1.2, mist: 1.3, draw: ruin('n', 'right', 0.34, -7, true) },
    { at: 0.56, tall: 0.62, draw: field(47, 150, 3, true) },
    { at: 0.76, tall: 1.1, mist: 1.3, draw: ruin('r', 'left', 0.34, 8, true) },
  ],
  [
    { at: 0.08, tall: 0.36, draw: crystals('left', 0.12) },
    { at: 0.32, tall: 1.2, mist: 1.3, draw: ruin('b', 'left', 0.34, 8, true) },
    { at: 0.5, tall: 0.4, draw: crystals('right', 0.14) },
    { at: 0.72, tall: 1.12, mist: 1.3, draw: ruin('p', 'right', 0.3, -9, true) },
    { at: 0.88, tall: 0.34, draw: crystals('left', 0.1) },
  ],
  [
    { at: 0.28, tall: 1.2, mist: 1.3, draw: king('right', 0.36, 4, true) },
    { at: 0.68, tall: 1.1, mist: 1.3, draw: king('left', 0.34, -5, true) },
  ],
];

function landmarks(spans: Span[], set: Landmark[][], width: number, unit: number, still: boolean, near: boolean): Piece[] {
  const wide = width > 600 ? width * 0.62 : width;
  return spans.flatMap(({ world, theme, top, bottom }) => {
    const tall = bottom - top;
    const brush: Brush = { width, wide, unit, theme, far: theme.ruins[0], near: theme.ruins[1], still };
    return set[world]!.map((mark, i): Piece => {
      const height = mark.tall * wide;
      const base = bottom - tall * mark.at + 30;
      const fog = near ? 92 : 78;
      return {
        top: base - height,
        bottom: base + 64,
        node: (
          <View key={`${near ? 'near' : 'far'}-${world}-${i}`} style={[styles.free, { top: base - height, left: 0, right: 0, height: height + 64 }]}>
            {mark.draw(brush, height)}
            {mark.mist ? (
              <Mist
                seed={world * 7 + i + (near ? 40 : 0)} width={width} height={fog * unit * mark.mist} tint={mix(theme.sky[near ? 2 : 1], theme.accent, near ? 0.14 : 0.24)}
                opacity={near ? 0.5 : 0.36} drift={20 + i * 3} still={still} floating style={styles.ground}
              />
            ) : null}
          </View>
        ),
      };
    });
  });
}

/** What each world is built of, far away, twice over. */
function walls(spans: Span[], width: number, unit: number): Piece[] {
  const strip = 270 * unit;
  return spans.flatMap(({ world, top, bottom }) =>
    [-0.12, 0.42].map((at, i): Piece => {
      const base = bottom - (bottom - top) * at;
      return {
        top: base - strip,
        bottom: base,
        node: (
          <View key={`${world}-wall-${i}`} style={[styles.free, { top: base - strip, left: 0, right: 0, height: strip, opacity: i ? 0.6 : 0.85 }]}>
            <FarScenery world={WORLD_ORDER[world]!} width={width} height={strip} />
          </View>
        ),
      };
    }),
  );
}

/* ------------------------------------------------------------ in the heavens */

/** Hangs where it is while its world goes by, and gives way to the next light at the border. */
function Heaven({ scroll, from, to, first, last, children }: { scroll: SharedValue<number>; /** Scroll offsets of the top and the bottom of its world. */ from: number; to: number; first: boolean; last: boolean; children: ReactNode }) {
  const soft = 260;
  const fading = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [from - soft, from + soft * 0.4, to - soft * 0.4, to + soft], [last ? 1 : 0, 1, 1, first ? 1 : 0], 'clamp'),
  }));
  return <Animated.View style={[styles.cover, fading]}>{children}</Animated.View>;
}

function light(world: number, theme: WorldTheme, width: number, screen: number, unit: number): ReactNode {
  if (world === 0) {
    const hole = 300 * unit;
    return (
      <>
        <Breach width={hole} rock={theme.sky[1]} accent={theme.accent} style={[styles.free, { top: screen * 0.1, right: -hole * 0.26 }]} />
        <Shaft width={width * 1.1} height={screen * 0.72} from={[width * 0.66, width * 1.04]} to={[-width * 0.02, width * 0.6]} strength={0.2} style={[styles.free, { top: screen * 0.1 + hole * 0.42, left: 0 }]} />
      </>
    );
  }
  if (world === 1) {
    const sun = 330 * unit;
    return (
      <>
        <Glow width={sun * 1.8} tint="#FF7A3A" strength={0.4} style={[styles.free, { top: screen * 0.36 - sun * 0.9, left: width * 0.66 - sun * 0.9 }]} />
        <RedSun size={sun} haze={mix(theme.sky[0], theme.sky[1], 0.35)} style={[styles.free, { top: screen * 0.36 - sun / 2, left: width * 0.66 - sun / 2 }]} />
      </>
    );
  }
  if (world === 2) {
    const moon = 226 * unit;
    return (
      <>
        <Stars width={width} height={screen * 0.7} style={styles.free} />
        <Glow width={moon * 1.8} tint="#BFD0FF" strength={0.3} style={[styles.free, { top: screen * 0.28 - moon * 0.9, right: width * 0.12 - moon * 0.9 }]} />
        <RingedMoon size={moon} style={[styles.free, { top: screen * 0.28 - moon / 2, right: width * 0.12 - moon / 2 }]} />
      </>
    );
  }
  return <Dawn width={width} height={screen * 0.72} accent={theme.accent} style={styles.free} />;
}

export interface SkyProps {
  climb: Climb;
  scroll: SharedValue<number>;
  /** Where the map is scrolled to when it opens. */
  start: number;
  screen: number;
  /** Lessons finished: as many lights wake in the Tree. */
  lights: number;
  /** Nobody is looking. */
  still: boolean;
}

/** Everything behind the path. Each layer is one view moving at its own speed; only what is near the screen exists. */
export const Sky = memo(function Sky({ climb, scroll, start, screen, lights, still }: SkyProps) {
  const { width, height } = climb;
  const around = useAround(scroll, start);
  const unit = Math.min(1.45, Math.max(0.9, width / 390));
  const spans = useMemo(() => spansFor(climb, screen, SKY), [climb, screen]);
  const air = useMemo(() => airs(spans, screen), [spans, screen]);
  const far = useMemo(() => [...walls(spans, width, unit), ...landmarks(spans, FAR, width, unit, still, false)], [spans, width, unit, still]);
  const near = useMemo(() => landmarks(spansFor(climb, screen, NEAR), CLOSE, width, unit, still, true), [climb, screen, width, unit, still]);
  const heavens = useMemo(() => spans.map(({ world, theme }) => light(world, theme, width, screen, unit)), [spans, width, screen, unit]);
  const range = Math.max(1, height - screen);

  const airMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * SKY }] }));
  const farMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * SKY }] }));
  const nearMoves = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() * NEAR }] }));
  const hanging = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(scroll.get(), [0, range], [40, -20]) }] }));

  const seen = (pieces: Piece[], speed: number) => pieces.filter(({ top, bottom }) => bottom > around * speed - screen * 0.4 && top < around * speed + screen * 1.4).map(({ node }) => node);

  /** Scroll offset at which a height on the sky layer is in the middle of the screen. */
  const offset = (y: number) => (y - screen / 2) / SKY;
  const looking = spans.findIndex((span) => around * SKY + screen / 2 >= span.top);
  const world = looking === -1 ? spans.length - 1 : looking;

  return (
    <View pointerEvents="none" style={styles.cover} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.layer, airMoves]}>{seen(air, SKY)}</Animated.View>
      <Animated.View style={[styles.cover, hanging]}>
        {spans.map((span, i) => {
          const from = offset(span.top) - 120;
          const to = offset(span.bottom) + 120;
          if (around < from - screen || around > to + screen) return null;
          return <Heaven key={span.world} scroll={scroll} from={from} to={to} first={i === 0} last={i === spans.length - 1}>{heavens[i]}</Heaven>;
        })}
      </Animated.View>
      {around < offset(spans[0]!.top) + screen ? <Summit scroll={scroll} spans={spans} offset={offset} width={width} screen={screen} lights={lights} looking={world} /> : null}
      <Animated.View style={[styles.layer, farMoves]}>{seen(far, SKY)}</Animated.View>
      {world === 3 ? <Floating width={width} height={screen} unit={unit} theme={WORLDS['grandmaster-citadel']} snow={SNOW} still={still} /> : null}
      <Animated.View style={[styles.layer, nearMoves]}>{seen(near, NEAR)}</Animated.View>
      <Weather world={WORLD_ORDER[world]!} width={width} height={screen} light still={still} />
    </View>
  );
});

/**
 * The Tree on the summit. From the Undercroft only its roots can be seen. Then it is a shape on the horizon, and it goes
 * on growing until it is the sky.
 */
function Summit({ scroll, spans, offset, width, screen, lights, looking }: { scroll: SharedValue<number>; spans: Span[]; offset: (y: number) => number; width: number; screen: number; lights: number; looking: number }) {
  const tall = Math.min(screen * 0.86, (Math.min(width, 700) * 1.5) / TREE_SHAPE);
  const theme = spans[Math.max(1, looking)]!.theme;
  const stops = [offset(spans[3]!.top), offset(spans[3]!.bottom), offset(spans[2]!.bottom), offset(spans[1]!.bottom), offset(spans[1]!.bottom) + 300] as const;
  const [top, fourth, third, second, gone] = stops;
  const growing = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.get(), [second - 260, gone - 260], [1, 0], 'clamp'),
    transform: [
      { translateY: interpolate(scroll.get(), [top, fourth, third, second], [screen * 0.1, screen * 0.02, -screen * 0.02, -screen * 0.02], 'clamp') },
      { scale: interpolate(scroll.get(), [top, fourth, third, second], [1, 0.74, 0.5, 0.32], 'clamp') },
    ],
  }));
  const ink = mix(theme.ruins[1], theme.sky[1], looking === 3 ? 0.2 : 0.5);
  return (
    <Animated.View style={[styles.free, { left: (width - tall * TREE_SHAPE) / 2, top: screen * 0.62 - tall, transformOrigin: 'bottom' }, growing]}>
      <Tree height={tall} ink={ink} rim={mix(ink, theme.accent, 0.6)} lights={lights} buried={0.16} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, left: 0, right: 0, height: 0 },
  free: { position: 'absolute' },
  ground: { bottom: 0 },
});
