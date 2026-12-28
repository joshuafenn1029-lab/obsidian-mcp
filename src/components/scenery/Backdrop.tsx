import { LinearGradient } from 'expo-linear-gradient';
import { memo, type ReactElement } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useProgress } from '../../progression';
import { WORLDS, color, type WorldTheme } from '../../theme';
import type { WorldId } from '../../types/lesson';
import { Glow } from '../kit/Glow';
import { mix, veil } from '../kit/ink';
import { COVER } from '../kit/layout';
import { Blades, Colosseum, RedSun } from './arena';
import { Bridge, Dawn, StoneKing } from './citadel';
import { FarScenery } from './FarScenery';
import { Floating } from './Floating';
import { Academy, Crystals, RingedMoon, Stars } from './library';
import { Mist } from './Mist';
import { Ruin } from './Ruin';
import { TREE_SHAPE, Tree } from './Tree';
import { Breach, Root, Shaft, Sleeper, Tombs } from './undercroft';
import { Weather } from './Weather';

interface Place {
  /** Of the screen. */
  w: number;
  h: number;
  /** 1 on an ordinary phone. */
  unit: number;
  theme: WorldTheme;
  /** Lanterns lit so far, and so lights in the Tree. */
  lights: number;
}

/**
 * Where the scenery steps back so that words can be read on top of it: how dark, at which share of the height.
 * Even the sun and the moon are dark enough for `boneDim` wherever a value is 0.72 or more.
 */
const SHADES = {
  /** A name at the top, a fighter below it, then the prompt and the board. */
  fight: [[0, 0.6], [0.09, 0.52], [0.2, 0.16], [0.4, 0.2], [0.5, 0.7], [1, 0.88]],
  /** A title, something to look at, then the small print. */
  door: [[0, 0.8], [0.2, 0.74], [0.32, 0.22], [0.66, 0.3], [0.78, 0.8], [1, 0.9]],
  /** Something to look at, then words all the way down. */
  scene: [[0, 0.3], [0.32, 0.3], [0.43, 0.76], [1, 0.9]],
  /** Words everywhere. */
  page: [[0, 0.76], [1, 0.88]],
} as const;
export type Shade = keyof typeof SHADES;

export interface BackdropProps {
  world: WorldId;
  /** Which parts have to stay quiet. Left out: none of them. */
  shade?: Shade;
}

/** Full-screen scenery for a world. Every place has its own light, landmark, ground and weather. Put it first in the screen. */
export const Backdrop = memo(function Backdrop({ world, shade }: BackdropProps) {
  const { width: w, height: h } = useWindowDimensions();
  const lights = useProgress((s) => Object.values(s.lessons).filter(({ stars }) => stars > 0).length);
  const theme = WORLDS[world];
  const unit = Math.min(1.5, Math.max(0.85, Math.min(w / 390, h / 780)));
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.cover}>
      <LinearGradient colors={theme.sky} locations={[0, 0.5, 1]} style={styles.cover} />
      {PLACES[world]({ w, h, unit, theme, lights })}
      <Weather world={world} width={w} height={h} light={shade !== undefined} />
      {shade ? <LinearGradient {...veils(shade)} style={styles.cover} /> : null}
    </View>
  );
});

type Several<T> = readonly [T, T, ...T[]];
const veils = (shade: Shade) => ({
  colors: SHADES[shade].map(([, dark]) => veil(color.lampblack, dark)) as unknown as Several<string>,
  locations: SHADES[shade].map(([at]) => at) as unknown as Several<number>,
});

const PLACES: Record<WorldId, (place: Place) => ReactElement> = {
  'beginner-dungeon': ({ w, h, unit, theme }) => {
    const [far, near] = theme.ruins;
    const hole = 330 * unit;
    const root = mix('#6E7A66', far, 0.45);
    const rim = mix(root, theme.accent, 0.5);
    return (
      <>
        <Breach width={hole} rock={theme.sky[1]} accent={theme.accent} style={[styles.free, { top: -h * 0.02, right: -hole * 0.2 }]} />
        <View style={[styles.free, { left: 0, right: 0, bottom: h * 0.2 }]}><FarScenery world="beginner-dungeon" width={w} height={h * 0.42} /></View>
        <Shaft width={w * 1.2} height={h * 0.72} from={[w * 0.6, w * 1.02]} to={[-w * 0.05, w * 0.62]} style={[styles.free, { top: hole * 0.4, left: 0 }]} />
        <Root kind={0} height={h * 0.66} fill={mix(root, near, 0.18)} rim={rim} style={[styles.free, { top: -h * 0.02, left: -h * 0.07 }]} />
        <Root kind={1} height={h * 0.5} fill={mix(root, near, 0.4)} rim={mix(rim, near, 0.3)} style={[styles.free, { top: h * 0.12, right: -h * 0.12 }]} />
        <Mist seed={12} width={w} height={h * 0.2} tint={mix(theme.sky[1], theme.accent, 0.42)} opacity={0.3} drift={30} floating style={{ bottom: h * 0.24 }} />
        <Sleeper width={w * 0.98} fill={mix(far, near, 0.62)} rim={mix(far, '#E9F2CF', 0.68)} ink={mix(far, theme.accent, 0.34)} style={[styles.free, { bottom: h * 0.15, right: -w * 0.2 }]} />
        <Mist seed={11} width={w} height={h * 0.14} tint={mix(theme.sky[1], theme.accent, 0.3)} opacity={0.34} drift={26} floating style={{ bottom: h * 0.12 }} />
        <Tombs width={Math.min(w, 560) * 0.98} fill={mix(near, far, 0.28)} rim={mix(near, theme.accent, 0.55)} ink={near} style={[styles.free, { bottom: h * 0.05, left: -w * 0.08 }]} />
        <Mist seed={16} width={w} height={h * 0.11} tint={mix(theme.sky[2], theme.accent, 0.16)} opacity={0.7} drift={19} style={{ bottom: 0 }} />
      </>
    );
  },

  'tactical-arena': ({ w, h, unit, theme }) => {
    const [far, near] = theme.ruins;
    const sun = 360 * unit;
    const ring = Math.max(w, 390) * 1.18;
    return (
      <>
        <Glow width={sun * 1.9} tint="#FF7A3A" strength={0.42} style={[styles.free, { top: h * 0.27 - sun * 0.95, left: w * 0.6 - sun * 0.95 }]} />
        <RedSun size={sun} haze={mix(theme.sky[0], theme.sky[1], 0.35)} style={[styles.free, { top: h * 0.27 - sun / 2, left: w * 0.6 - sun / 2 }]} />
        <Colosseum width={ring} fill={mix(far, near, 0.42)} rim={mix(far, theme.accent, 0.62)} back={mix(far, theme.sky[0], 0.3)} style={[styles.free, { bottom: h * 0.53, left: (w - ring) / 2 - w * 0.03 }]} />
        <View style={[styles.free, styles.wide, { height: h * 0.54, bottom: 0, backgroundColor: mix(far, near, 0.42) }]} />
        <LinearGradient colors={[veil(theme.accent, 0.22), veil(near, 0.6), near]} locations={[0, 0.35, 1]} style={[styles.free, styles.wide, { height: h * 0.54, bottom: 0 }]} />
        <Mist seed={22} width={w} height={h * 0.1} tint={mix(theme.sky[0], theme.accent, 0.45)} opacity={0.42} drift={26} floating style={{ bottom: h * 0.47 }} />
        <Blades seed={4} width={w} height={h * 0.13} tall={42 * unit} count={15} fill={mix(far, near, 0.62)} rim={mix(far, theme.accent, 0.6)} cloth={mix(color.wax, near, 0.25)} style={[styles.free, { bottom: h * 0.4, left: 0 }]} />
        <Ruin piece="n" height={330 * unit} fill={mix(near, far, 0.22)} rim={mix(near, theme.accent, 0.5)} ink={mix(near, color.lampblack, 0.6)} lean={-17} buried={0.34} style={[styles.free, { left: -92 * unit, bottom: h * 0.18 }]} />
        <Blades seed={8} width={w} height={h * 0.2} tall={86 * unit} count={8} fill={mix(near, far, 0.12)} rim={mix(near, theme.accent, 0.55)} cloth={mix(color.wax, near, 0.4)} style={[styles.free, { bottom: h * 0.2, left: 0 }]} />
        <Mist seed={27} width={w} height={h * 0.12} tint={mix(theme.sky[2], theme.accent, 0.2)} opacity={0.6} drift={19} floating style={{ bottom: h * 0.13 }} />
        <Blades seed={13} width={w} height={h * 0.26} tall={158 * unit} count={4} fill={mix(near, color.lampblack, 0.35)} rim={mix(near, theme.accent, 0.42)} cloth={mix(color.wax, near, 0.55)} style={[styles.free, { bottom: 0, left: 0 }]} />
      </>
    );
  },

  'opening-wizard': ({ w, h, unit, theme }) => {
    const [far, near] = theme.ruins;
    const moon = 250 * unit;
    const hall = Math.min(w, 620) * 1.24;
    const shore = h * 0.6;
    return (
      <>
        <Stars width={w} height={h * 0.6} style={styles.free} />
        <Glow width={moon * 1.9} tint="#BFD0FF" strength={0.32} style={[styles.free, { top: h * 0.13 - moon * 0.95, left: w * 0.2 - moon * 0.95 }]} />
        <RingedMoon size={moon} style={[styles.free, { top: h * 0.13 - moon / 2, left: w * 0.2 - moon / 2 }]} />
        <Mist seed={33} width={w} height={h * 0.12} tint={mix(theme.sky[0], theme.accent, 0.4)} opacity={0.26} drift={30} floating style={{ top: shore - h * 0.17 }} />
        <LinearGradient colors={[mix(theme.sky[0], theme.sky[1], 0.4), theme.sky[1], theme.sky[2]]} locations={[0, 0.3, 1]} style={[styles.free, styles.wide, { top: shore, bottom: 0 }]} />
        <Academy width={hall} fill={mix(far, near, 0.5)} rim={mix(far, theme.accent, 0.62)} back={mix(far, theme.sky[0], 0.35)} water={mix(theme.sky[1], theme.sky[2], 0.12)} style={[styles.free, { top: shore - hall * (214 / 340), left: w * 0.5 - hall * 0.4 }]} />
        <View style={[styles.free, { left: 0, right: 0, bottom: h * 0.06, opacity: 0.55 }]}><FarScenery world="opening-wizard" width={w} height={h * 0.24} /></View>
        <Mist seed={38} width={w} height={h * 0.12} tint={mix(theme.sky[1], theme.accent, 0.3)} opacity={0.4} drift={22} floating style={{ bottom: h * 0.18 }} />
        <Ruin piece="b" height={270 * unit} fill={mix(near, far, 0.18)} rim={mix(near, theme.accent, 0.55)} ink={mix(near, color.lampblack, 0.6)} lean={-12} buried={0.3} style={[styles.free, { right: -70 * unit, bottom: h * 0.06 }]} />
        <Glow width={260 * unit} height={170 * unit} tint={theme.accent} strength={0.4} style={[styles.free, { left: -90 * unit, bottom: -30 * unit }]} />
        <Crystals width={170 * unit} tint={theme.accent} night={near} style={[styles.free, { left: -34 * unit, bottom: -6 * unit }]} />
        <Crystals width={104 * unit} tint={theme.accent} night={near} mirrored style={[styles.free, { right: 24 * unit, bottom: -10 * unit }]} />
      </>
    );
  },

  'grandmaster-citadel': ({ w, h, unit, theme, lights }) => {
    const [far, near] = theme.ruins;
    const tree = Math.min(h * 0.6, (w * 1.3) / TREE_SHAPE);
    const snow = '#F6E8DC';
    const ink = mix(near, color.lampblack, 0.25);
    return (
      <>
        <Dawn width={w} height={h * 0.62} accent={theme.accent} style={styles.free} />
        <Tree height={tree} ink={mix(near, theme.sky[1], 0.25)} rim={mix(near, theme.accent, 0.75)} lights={lights} buried={0.05} style={[styles.free, { top: h * 0.605 - tree, left: (w - tree * TREE_SHAPE) / 2 }]} />
        <View style={[styles.free, { left: 0, right: 0, bottom: h * 0.2 }]}><FarScenery world="grandmaster-citadel" width={w} height={h * 0.3} /></View>
        <Bridge width={w * 0.96} fill={mix(far, near, 0.55)} rim={mix(far, theme.accent, 0.7)} snow={snow} style={[styles.free, { right: -w * 0.24, bottom: h * 0.2 }]} />
        <Mist seed={44} width={w} height={h * 0.14} tint={mix(theme.sky[0], '#FFFFFF', 0.35)} opacity={0.42} drift={26} floating style={{ bottom: h * 0.24 }} />
        <StoneKing height={250 * unit} fill={mix(far, near, 0.62)} rim={mix(far, theme.accent, 0.8)} ink={ink} snow={snow} lean={3} style={[styles.free, { right: -42 * unit, bottom: h * 0.12 }]} />
        <Mist seed={47} width={w} height={h * 0.12} tint={mix(theme.sky[1], '#FFFFFF', 0.25)} opacity={0.4} drift={24} floating style={{ bottom: h * 0.1 }} />
        <StoneKing height={390 * unit} fill={mix(near, far, 0.2)} rim={mix(near, theme.accent, 0.72)} ink={ink} snow={snow} lean={-3} style={[styles.free, { left: -104 * unit, bottom: h * 0.02 }]} />
        <Floating width={w} height={h} unit={unit} theme={theme} snow={snow} />
        <Mist seed={49} width={w} height={h * 0.13} tint={mix(theme.sky[2], '#FFFFFF', 0.3)} opacity={0.72} drift={19} style={{ bottom: 0 }} />
      </>
    );
  },
};

const styles = StyleSheet.create({ cover: COVER, free: { position: 'absolute' }, wide: { left: 0, right: 0 } });
