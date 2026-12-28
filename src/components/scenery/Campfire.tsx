import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { useCalm } from '../../progression';
import { color } from '../../theme';
import { Glow } from '../kit/Glow';
import { mix } from '../kit/ink';

const WOOD = '#6B4327';
const IRON = '#3A3D49';
const OUTER = 'M75 74C85 88 97 93 95 108C95 116 55 116 55 108C53 95 64 91 67 84C69 91 73 90 75 74Z';
const INNER = 'M76 88C82 96 88 100 87 109C87 114 63 114 63 109C62 101 69 99 71 94C72 98 75 97 76 88Z';

/** Somewhere to sit down: a small fire, a borrowed lance, and a kettle that is always about to boil. 160 wide, 126 tall. */
export const Campfire = memo(function Campfire({ width }: { width: number }) {
  const calm = useCalm();
  const height = width * (126 / 160);
  const flame = (d: string, fill: string, seconds: number, low: number, high: number) => {
    const art = <Svg width={width} height={height} viewBox="0 0 160 126"><Path d={d} fill={fill} /></Svg>;
    if (calm) return <View style={StyleSheet.absoluteFill}>{art}</View>;
    return (
      <Animated.View
        style={[StyleSheet.absoluteFill, {
          transformOrigin: '47% 90%',
          animationName: { '0%': { transform: [{ scaleY: low }, { skewX: '-3deg' }] }, '45%': { transform: [{ scaleY: high }, { skewX: '2deg' }] }, '70%': { transform: [{ scaleY: (low + high) / 2 }, { skewX: '4deg' }] }, '100%': { transform: [{ scaleY: low }, { skewX: '-3deg' }] } },
          animationDuration: `${seconds}s`,
          animationIterationCount: 'infinite',
          animationTimingFunction: 'ease-in-out',
        }]}
      >
        {art}
      </Animated.View>
    );
  };
  return (
    <View style={{ width, height }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Glow width={width * 2.2} height={height * 2} tint={color.lantern} strength={0.4} style={[styles.glow, { left: -width * 0.63, top: -height * 0.32 }]} />
      <Svg width={width} height={height} viewBox="0 0 160 126" style={StyleSheet.absoluteFill}>
        <Path d="M20 116L31 41L23 30M31 41L39 29M130 116L119 41L111 29M119 41L127 30" stroke={WOOD} strokeWidth={4.6} strokeLinecap="round" fill="none" />
        <Path d="M4 40L142 35.500L158 33L142 31.500L4 35.500Z" fill={mix(color.moon, color.lampblack, 0.35)} />
        <Path d="M4 36.500L142 32.500" stroke={color.moon} strokeWidth={1.2} />
        <Path d="M75 35V46M61 58C61 43 89 43 89 58" stroke={mix(IRON, color.moon, 0.3)} strokeWidth={2.2} fill="none" />
        <Path d="M92 64L104 57L107 61L97 74Z" fill={IRON} />
        <Path d="M56 60C56 53 94 53 94 60C99 72 92 82 75 82C58 82 51 72 56 60Z" fill={IRON} />
        <Path d="M57 74C60 80 67 82 75 82C84 82 90 80 93 74" stroke={color.lantern} strokeWidth={2.4} strokeLinecap="round" fill="none" opacity={0.85} />
        <Path d="M64 55C67 50 83 50 86 55Z" fill={mix(IRON, color.moon, 0.22)} />
        <Circle cx={75} cy={50} r={2.6} fill={mix(IRON, color.moon, 0.4)} />
        <Path d="M108 54C105 49 112 47 109 41M114 53C112 49 117 46 115 41" stroke={color.bone} strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.5} />
      </Svg>
      {flame(OUTER, '#F07A2E', 2.3, 0.92, 1.12)}
      {flame(INNER, color.lanternGlow, 2.9, 0.9, 1.16)}
      <Svg width={width} height={height} viewBox="0 0 160 126" style={StyleSheet.absoluteFill}>
        <Path d="M46 117L103 104L106 111L49 124Z" fill={WOOD} />
        <Path d="M104 117L47 104L44 111L101 124Z" fill={mix(WOOD, color.lampblack, 0.3)} />
        <Path d="M46 117L103 104M104 117L47 104" stroke={color.lantern} strokeWidth={1.3} opacity={0.7} />
        {[[36, 119, 9], [50, 122, 7], [100, 122, 8], [114, 119, 9]].map(([x, y, r]) => <Ellipse key={x} cx={x} cy={y} rx={r} ry={r! * 0.55} fill={mix(color.ash, color.moon, 0.16)} />)}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({ glow: { position: 'absolute' } });
