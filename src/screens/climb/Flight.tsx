import { Fragment, memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Glow, mix } from '../../components';
import { dice } from '../../components/kit/dice';
import { useSvgId } from '../../components/kit/Glow';
import { CURRICULUM } from '../../data/curriculum';
import { Icon, WORLDS, WORLD_ORDER, color, font } from '../../theme';
import { DoorArt, EMBLEMS, GreatDoorArt, LanternArt } from './fixtures';
import { Leftover, hasLeftover } from './leftovers';
import type { Climb, Spot } from './path';
import { brokenSlab, pathSlab } from './stone';

export const PER_FLIGHT = 5;

const STAR: [number, number][] = [
  [5, 0],
  [6.3, 3.5],
  [10, 3.8],
  [7.1, 6.1],
  [8.1, 9.8],
  [5, 7.7],
  [1.9, 9.8],
  [2.9, 6.1],
  [0, 3.8],
  [3.7, 3.5],
];

/** Stars `from` up to `to` of a row, as one path. */
const starRow = (from: number, to: number): string =>
  Array.from({ length: to - from }, (_, i) => `M${STAR.map(([x, y]) => `${(x + (from + i) * 11.4).toFixed(1)} ${y}`).join('L')}Z`).join('');

export interface FlightProps {
  climb: Climb;
  /** 0 is the lowest. */
  index: number;
  /** The square the pawn stands on. */
  current: number;
  /** Stars of the five squares, lowest first, as one string so it can be compared cheaply. */
  stars: string;
  calm: boolean;
  onPress: (lesson: number) => void;
}

/** Room above and below the five squares for doors, glows and the sides of the stone. */
export function flightBox(climb: Climb, index: number): { top: number; height: number } {
  const lowest = climb.spots[index * PER_FLIGHT]!;
  const highest = climb.spots[index * PER_FLIGHT + PER_FLIGHT - 1]!;
  const above = climb.tile * (highest.door === 'great' ? 1.95 : 1.05);
  const top = highest.y - above;
  return { top, height: lowest.y - top + climb.flat / 2 + climb.tile * 1.05 };
}

/** Five squares of the climb and whatever stands on them, drawn from the farthest to the nearest. */
export const Flight = memo(function Flight({ climb, index, current, stars, calm, onPress }: FlightProps) {
  const id = useSvgId('flight');
  const { top, height } = flightBox(climb, index);
  const spots = climb.spots.slice(index * PER_FLIGHT, (index + 1) * PER_FLIGHT);
  const world = WORLDS[WORLD_ORDER[spots[0]!.world]!];
  const night = mix(world.sky[2], color.lampblack, 0.35);
  const { tile, flat, rise, width } = climb;

  const gloom = (lesson: number) => (lesson <= current ? 0 : Math.min(0.8, 0.4 + (lesson - current) * 0.03));
  const nearest = gloom(spots[0]!.lesson);
  const farthest = gloom(spots[spots.length - 1]!.lesson);
  const sideLit = mix(world.squareLip, world.squareDark, 0.4);
  const sideShade = mix(world.squareLip, color.lampblack, 0.12);

  const stones = useMemo(
    () =>
      spots.map((spot) => {
        const roll = dice(spot.lesson * 7 + 3);
        const y = spot.y - top;
        const w = tile * spot.scale;
        const f = flat * spot.scale;
        const own = pathSlab(spot.lesson, spot.x, y, w, f, tile * 0.86);
        const debris = [];
        const sunk = roll(4, 15);
        const leftover = hasLeftover(spot.lesson);
        if (spot.door !== 'great') {
          const behind = roll() < 0.55 || leftover;
          if (behind) debris.push({ behind: true, ...brokenSlab(spot.lesson, spot.x - (spot.next * tile) / 2, y - flat / 2 + sunk, tile, flat, tile * 0.6, spot.next > 0 ? -1 : 1) });
          if (roll() < 0.34) {
            debris.push({
              behind: false,
              ...brokenSlab(spot.lesson + 200, spot.x - (spot.previous * tile) / 2, y + flat / 2 + rise * roll(0.85, 1.15), tile, flat, tile * 0.55, spot.previous > 0 ? -1 : 1),
            });
          }
        }
        const ledge = leftover ? { x: spot.x - spot.next * tile * 0.62, y: y - flat * 0.46 + sunk } : null;
        return { spot, y, own, debris, ledge };
        // The layout never changes for a given width.
      }),
    [climb, index],
  );

  return (
    <View style={[styles.flight, { top, height, width }]} pointerEvents="box-none">
      <Svg width={width} height={height} style={styles.art} pointerEvents="none">
        <Defs>
          <LinearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mix(sideLit, night, nearest)} />
            <Stop offset="0.5" stopColor={mix(sideLit, night, Math.max(0.55, nearest))} />
            <Stop offset="1" stopColor={night} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mix(sideShade, night, nearest * 0.8)} />
            <Stop offset="0.55" stopColor={mix(sideShade, night, Math.max(0.6, nearest))} />
            <Stop offset="1" stopColor={night} stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id={`${id}g`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color.lanternGlow} stopOpacity={0.62} />
            <Stop offset="0.4" stopColor={color.lantern} stopOpacity={0.26} />
            <Stop offset="1" stopColor={color.lantern} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.lantern} stopOpacity={0.5} />
            <Stop offset="1" stopColor={color.lanternGlow} />
          </LinearGradient>
        </Defs>
        {[...stones].reverse().map(({ spot, y, own, debris, ledge }) => (
          <Square
            key={spot.lesson}
            id={id}
            climb={climb}
            spot={spot}
            y={y}
            own={own}
            debris={debris}
            ledge={ledge}
            stars={Number(stars[spots.indexOf(spot)] ?? 0)}
            here={spot.lesson === current}
            gloom={spot.lesson <= current ? 0 : Math.max(nearest, Math.min(farthest, gloom(spot.lesson)))}
            night={night}
          />
        ))}
      </Svg>
      {stones.map(({ spot, y }, i) => {
        const done = Number(stars[i] ?? 0) > 0;
        const meta = CURRICULUM[spot.lesson - 1]!;
        const base = spot.light ? world.squareLight : world.squareDark;
        return (
          <View key={spot.lesson} style={styles.over} pointerEvents="box-none">
            {done && !calm ? <Flicker x={spot.x - spot.next * tile * 0.36 * spot.scale} y={y - tile * 0.2} size={tile * 0.95} seed={spot.lesson} /> : null}
            {spot.door === 'none' ? (
              <View pointerEvents="none" style={[styles.icon, { left: spot.x - tile * 0.18, top: y - tile * 0.18, width: tile * 0.36, height: tile * 0.36 }]}>
                <Icon
                  name={meta.icon}
                  size={tile * 0.3}
                  strokeWidth={2.6}
                  color={spot.lesson <= current ? mix(base, color.lampblack, 0.55) : mix(mix(base, night, gloom(spot.lesson)), color.bone, 0.18)}
                />
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Square ${spot.lesson}, ${meta.title}. ${done ? `Finished, ${stars[i]} of 3 stars` : spot.lesson === current ? 'You are here' : 'Locked'}${spot.door === 'none' ? '' : `. ${spot.door === 'great' ? 'Great door' : 'Elite door'}`}`}
              onPress={() => onPress(spot.lesson)}
              style={{
                position: 'absolute',
                left: spot.x - tile * 0.42 * spot.scale,
                top: y - flat * 0.5 * spot.scale,
                width: tile * 0.84 * spot.scale,
                height: Math.max(48, flat * spot.scale + 6),
              }}
            />
          </View>
        );
      })}
    </View>
  );
});

interface SquareProps {
  id: string;
  climb: Climb;
  spot: Spot;
  y: number;
  own: ReturnType<typeof pathSlab>;
  debris: (ReturnType<typeof brokenSlab> & { behind: boolean })[];
  /** Where something was left standing, if anything was. */
  ledge: { x: number; y: number } | null;
  stars: number;
  here: boolean;
  gloom: number;
  night: string;
}

function Square({ id, climb, spot, y, own, debris, ledge, stars, here, gloom, night }: SquareProps) {
  const { tile, flat } = climb;
  const world = WORLDS[WORLD_ORDER[spot.world]!];
  const done = stars > 0;
  const dark = (hex: string) => mix(hex, night, gloom);
  const warm = (hex: string) => (done || here ? mix(hex, color.lantern, here ? 0.2 : 0.13) : dark(hex));
  const base = spot.light ? world.squareLight : world.squareDark;
  const other = spot.light ? world.squareDark : world.squareLight;
  const face = warm(base);
  const side = `url(#${id}l)`;
  const shade = `url(#${id}r)`;
  const rubble = mix(mix(other, world.squareLip, 0.4), night, Math.min(0.86, 0.5 + gloom * 0.5));
  const w = tile * spot.scale;
  const f = flat * spot.scale;
  const free = -spot.previous as 1 | -1;
  const plaque = free > 0 ? `matrix(1 -0.5 0 1 ${spot.x} ${y + f / 2})` : `matrix(1 0.5 0 1 ${spot.x - w / 2} ${y})`;
  const ink = done || here ? mix(face, color.bone, 0.75) : mix(face, color.bone, 0.62);
  const lanternAt = `translate(${spot.x - (spot.next * w) / 2 + spot.next * tile * 0.13} ${y + flat * 0.06}) scale(${(tile * 0.4) / 64})`;
  const foot = y + f * 0.1;

  const heap = (part: SquareProps['debris'][number]) => (
    <Fragment key={part.top}>
      <Path d={part.left} fill={side} />
      <Path d={part.right} fill={shade} />
      <Path d={part.top} fill={rubble} />
    </Fragment>
  );

  return (
    <>
      {debris.filter((part) => part.behind).map(heap)}
      {ledge ? (
        <G transform={`translate(${ledge.x - tile * 0.21} ${ledge.y - tile * 0.4}) scale(${tile * 0.0105})`}>
          <Leftover lesson={spot.lesson} night={night} gloom={Math.min(0.5, gloom * 0.75)} />
        </G>
      ) : null}
      <Path d={own.left} fill={side} />
      <Path d={own.right} fill={shade} />
      <Path d={own.top} fill={face} />
      <Path d={own.carving} stroke={mix(face, night, 0.4)} strokeWidth={1.2} fill="none" />
      <Path d={own.lip} stroke={mix(face, done || here ? color.lanternGlow : color.bone, done || here ? 0.55 : 0.2)} strokeWidth={1.5} fill="none" />
      <G transform={plaque}>
        <SvgText x={w * 0.07} y={tile * 0.185} fontFamily={font.display} fontSize={tile * 0.17} fill={ink}>
          {spot.lesson}
        </SvgText>
        {done ? (
          <G transform={`translate(${w * 0.07 + tile * 0.215} ${tile * 0.1}) scale(${tile * 0.0066})`}>
            <Path d={starRow(0, stars)} fill={color.lanternGlow} />
            {stars < 3 ? <Path d={starRow(stars, 3)} fill={mix(world.squareLip, color.lampblack, 0.35)} /> : null}
          </G>
        ) : null}
      </G>
      {done ? <Ellipse cx={spot.x - (spot.next * w) / 2 + spot.next * tile * 0.3} cy={y - tile * 0.1} rx={tile * 0.72} ry={tile * 0.56} fill={`url(#${id}g)`} /> : null}
      {spot.door === 'elite' ? (
        <G transform={`translate(${spot.x - tile * 0.31} ${foot - tile * 0.868}) scale(${tile * 0.0062})`}>
          <DoorArt
            open={done}
            stone={warm(mix(world.squareDark, world.squareLight, 0.3))}
            rim={mix(warm(world.squareLight), done ? color.lanternGlow : world.accent, 0.4)}
            emblem={EMBLEMS[spot.world]!}
            light={`url(#${id}d)`}
          />
        </G>
      ) : null}
      {spot.door === 'great' ? (
        <G transform={`translate(${spot.x - tile * 1.066} ${y + flat * 0.12 - tile * 1.64}) scale(${tile * 0.0082})`}>
          <GreatDoorArt
            open={done}
            stone={warm(mix(world.squareDark, world.squareLight, 0.18))}
            rim={mix(warm(world.squareLight), done ? color.lanternGlow : world.accent, 0.4)}
            emblem={EMBLEMS[spot.world]!}
            light={`url(#${id}d)`}
          />
        </G>
      ) : null}
      {spot.door === 'great' ? null : (
        <G transform={lanternAt}>
          <LanternArt lit={done} stone={dark(world.squareLip)} side={spot.next > 0 ? 1 : -1} />
        </G>
      )}
      {debris.filter((part) => !part.behind).map(heap)}
    </>
  );
}

/** Candlelight is never quite still. */
const Flicker = memo(function Flicker({ x, y, size, seed }: { x: number; y: number; size: number; seed: number }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: x - size / 2, top: y - size / 2 },
        {
          animationName: { '0%': { opacity: 0.35 }, '22%': { opacity: 0.8 }, '41%': { opacity: 0.5 }, '63%': { opacity: 0.95 }, '80%': { opacity: 0.6 }, '100%': { opacity: 0.35 } },
          animationDuration: `${2.6 + (seed % 5) * 0.47}s`,
          animationDelay: `${-(seed % 7) * 0.6}s`,
          animationIterationCount: 'infinite',
          animationTimingFunction: 'ease-in-out',
        },
      ]}
    >
      <Glow width={size} tint={color.lanternGlow} strength={0.3} />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  flight: { position: 'absolute', left: 0 },
  art: { position: 'absolute', left: 0, top: 0 },
  over: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  icon: { position: 'absolute', alignItems: 'center', justifyContent: 'center', transform: [{ scaleY: 0.5 }, { rotate: '-45deg' }] },
});
