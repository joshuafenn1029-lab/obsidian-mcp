import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useProgress } from '../../progression';
import { WORLDS, color } from '../../theme';
import type { WorldId } from '../../types/lesson';
import { Glow } from '../kit/Glow';
import { mix, veil } from '../kit/ink';
import { COVER } from '../kit/layout';
import { Clock } from './Clock';
import { Mist } from './Mist';
import { Ruin } from './Ruin';
import { FarScenery } from './FarScenery';

/** Which giants stand in each world: far left, far right, then the near one. */
const GIANTS = {
  'beginner-dungeon': { far: ['p', 'r'], near: 'r' },
  'tactical-arena': { far: ['n', 'q'], near: 'n' },
  'opening-wizard': { far: ['b', 'p'], near: 'b' },
  'grandmaster-citadel': { far: ['q', 'r'], near: 'k' },
} as const;

/** The hands stop here, and only the sealed move will start them again. */
export const STOPPED = { lit: { hour: -2, minute: -22 }, dark: { hour: 222, minute: 150 } } as const;

/** Full-screen scenery for a world: sky, clocks, ruins, mist. Put it first in the screen. */
export const Backdrop = memo(function Backdrop({ world, boss = false }: { world: WorldId; /** Darker and closer, for boss fights. */ boss?: boolean }) {
  const { width, height } = useWindowDimensions();
  const running = useProgress((s) => (s.lessons[100]?.stars ?? 0) > 0);
  const theme = WORLDS[world];
  const giants = GIANTS[world];
  const unit = Math.min(1.5, Math.max(0.85, Math.min(width / 390, height / 780)));
  const close = boss ? 1.35 : 1;
  const clock = 210 * unit * close;
  const [farInk, nearInk] = theme.ruins;
  const farTall = 250 * unit * close;
  const nearTall = 430 * unit * close;

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.cover}>
      <LinearGradient colors={theme.sky} locations={[0, 0.5, 1]} style={styles.cover} />
      <Glow width={clock * 2.1} tint={theme.accent} strength={0.3} style={[styles.free, { top: height * 0.06 - clock * 0.55, right: -clock * 0.85 }]} />
      <View style={[styles.free, { top: height * 0.06, right: -clock * 0.3 }]}>
        <Clock size={clock} lit accent={theme.accent} {...STOPPED.lit} running={running} />
      </View>
      <View style={[styles.free, { top: height * 0.2, left: -clock * 0.28 }]}>
        <Clock size={clock * 0.72} lit={false} accent={theme.accent} {...STOPPED.dark} running={running} />
      </View>

      <View style={[styles.free, { left: 0, right: 0, bottom: height * 0.26 }]}>
        <FarScenery world={world} width={width} height={height * 0.36} />
      </View>
      <Ruin
        piece={giants.far[0]}
        height={farTall}
        fill={farInk}
        rim={mix(farInk, theme.accent, 0.5)}
        ink={mix(farInk, nearInk, 0.55)}
        lean={-7}
        buried={0.32}
        style={[styles.free, { left: width * 0.06, bottom: height * 0.18 }]}
      />
      <Ruin
        piece={giants.far[1]}
        height={farTall * 1.2}
        fill={mix(farInk, nearInk, 0.3)}
        rim={mix(farInk, theme.accent, 0.5)}
        ink={mix(farInk, nearInk, 0.8)}
        lean={5}
        mirrored
        buried={0.3}
        style={[styles.free, { right: width * 0.1, bottom: height * 0.13 }]}
      />
      <Mist seed={theme.order * 11} width={width} height={height * 0.16} tint={mix(theme.sky[1], theme.accent, 0.3)} opacity={0.3} drift={26} floating style={{ bottom: height * 0.13 }} />

      <Ruin
        piece={giants.near}
        height={nearTall}
        fill={nearInk}
        rim={mix(nearInk, theme.accent, 0.55)}
        ink={mix(nearInk, color.lampblack, 0.7)}
        lean={9}
        buried={0.2}
        style={[styles.free, { left: -nearTall * 0.2, bottom: -height * 0.05 }]}
      />
      <Mist seed={theme.order * 11 + 5} width={width} height={height * 0.13} tint={mix(theme.sky[2], theme.accent, 0.16)} opacity={0.72} drift={19} style={{ bottom: 0 }} />
      {boss ? <LinearGradient colors={[veil(color.lampblack, 0.72), veil(color.lampblack, 0.3), veil(color.lampblack, 0.86)]} locations={[0, 0.42, 1]} style={styles.cover} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({ cover: COVER, free: { position: 'absolute' } });
