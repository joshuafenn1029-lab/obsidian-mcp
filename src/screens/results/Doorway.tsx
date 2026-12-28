import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { Portrait } from '../../coach';
import { Glow, mix } from '../../components';
import { useSvgId } from '../../components/kit/Glow';
import { useCalm } from '../../progression';
import { WORLDS, color } from '../../theme';
import type { WorldId } from '../../types/lesson';
import type { Mood } from '../../types/lesson';
import { DoorArt, EMBLEMS, GreatDoorArt, LanternArt } from '../climb/fixtures';

export interface DoorwayProps {
  world: WorldId;
  great: boolean;
  width: number;
  height: number;
  mood: Mood;
  /** The lantern beside the door is lit once this turns true. */
  lit: boolean;
}

/** The door standing open, its seal in two on the step, and a lantern that is about to be lit. */
export function Doorway({ world, great, width, height, mood, lit }: DoorwayProps) {
  const id = useSvgId('doorway');
  const calm = useCalm();
  const theme = WORLDS[world];
  const order = theme.order - 1;
  const flame = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    if (!lit) return;
    flame.set(calm ? 1 : withSequence(withTiming(1.25, { duration: 260, easing: Easing.out(Easing.quad) }), withDelay(60, withTiming(1, { duration: 420 }))));
  }, [lit, calm, flame]);
  const burning = useAnimatedStyle(() => ({ opacity: Math.min(1, flame.get()), transform: [{ scale: 0.6 + flame.get() * 0.4 }] }));

  const stone = mix(mix(theme.squareDark, theme.squareLight, 0.3), color.lantern, 0.1);
  const door = { open: true, stone, rim: mix(theme.squareLight, color.lanternGlow, 0.45), emblem: EMBLEMS[order]!, light: `url(#${id})` };
  const tall = height * 0.86;
  const post = height * 0.6;
  const middle = width / 2;
  const lamp = { x: middle + width * 0.29, y: height - 14 };

  return (
    <View style={{ width, height }} pointerEvents="none">
      <Glow width={width * 1.1} height={height * 1.3} tint={color.lantern} strength={0.4} style={{ position: 'absolute', left: -width * 0.05, top: -height * 0.12 }} />
      <Svg width={width} height={height} style={styles.layer}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.lantern} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color.lanternGlow} />
          </LinearGradient>
        </Defs>
        <Path
          d={`M${middle - width * 0.47} ${height - 12}L${middle - width * 0.36} ${height - 30}H${middle + width * 0.36}L${middle + width * 0.47} ${height - 12}Z`}
          fill={mix(theme.squareLight, color.lampblack, 0.35)}
        />
        <Path d={`M${middle - width * 0.47} ${height - 12}H${middle + width * 0.47}V${height}H${middle - width * 0.47}Z`} fill={theme.squareLip} />
        <Ellipse cx={middle} cy={height - 20} rx={width * 0.2} ry={7} fill={color.lanternGlow} opacity={0.5} />
        {great ? (
          <G transform={`translate(${middle - 1.3 * tall * 0.5} ${height - 22 - tall}) scale(${tall / 200})`}>
            <GreatDoorArt {...door} />
          </G>
        ) : (
          <G transform={`translate(${middle - (tall / 140) * 50} ${height - 22 - tall}) scale(${tall / 140})`}>
            <DoorArt {...door} />
          </G>
        )}
        <G transform={`translate(${lamp.x} ${lamp.y}) scale(${post / 64})`}>
          <LanternArt lit={lit} stone={theme.squareLip} side={-1} />
        </G>
      </Svg>
      <Animated.View style={[styles.free, { left: lamp.x - post * 1.18, top: lamp.y - post * 1.55 }, burning]}>
        <Glow width={post * 1.9} tint={color.lanternGlow} strength={0.75} />
      </Animated.View>
      <View style={[styles.free, { left: middle - width * 0.42, bottom: 10 }]}>
        <Portrait who="coach" mood={mood} size={height * 0.6} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
  free: { position: 'absolute' },
});
