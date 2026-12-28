import { memo } from 'react';
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';
import { WORLDS } from '../../theme';
import type { WorldId } from '../../types/lesson';
import { useSvgId } from '../kit/Glow';
import { mix, veil } from '../kit/ink';
import { ARCADE, BANNER_CLOTH, BANNER_POLE, BOARDS, BOOKS, SHELVES, VAULT } from './shapes';

export interface FarSceneryProps {
  world: WorldId;
  width: number;
  height: number;
}

/** What each world is built of, far away: vaults, arena seats, bookshelves, hills. The foot of it dissolves. */
export const FarScenery = memo(function FarScenery({ world, width, height }: FarSceneryProps) {
  const id = useSvgId('far');
  const theme = WORLDS[world];
  const back = mix(theme.sky[1], theme.ruins[0], 0.55);
  const front = mix(theme.sky[1], theme.ruins[0], 0.8);
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={1} />
          <Stop offset="0.96" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <Mask id={`${id}mask`} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
          <Rect x={0} y={0} width={width} height={height} fill={`url(#${id}fade)`} />
        </Mask>
      </Defs>
      <G mask={`url(#${id}mask)`}>
        {world === 'beginner-dungeon' ? <Vaults width={width} height={height} back={back} front={front} /> : null}
        {world === 'tactical-arena' ? <Seats width={width} height={height} back={back} front={front} cloth={mix(theme.sky[0], theme.ruins[0], 0.4)} /> : null}
        {world === 'opening-wizard' ? <Stacks width={width} height={height} back={back} front={front} ink={theme.sky[1]} /> : null}
        {world === 'grandmaster-citadel' ? <Hills width={width} height={height} back={back} front={front} light={veil(theme.accent, 0.3)} /> : null}
      </G>
    </Svg>
  );
});

interface PartProps {
  width: number;
  height: number;
  back: string;
  front: string;
}

const many = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

function Vaults({ width, height, back, front }: PartProps) {
  const far = height / 230;
  const near = height / 176;
  const bay = (key: string, i: number, scale: number, start: number, top: number, fill: string) => {
    const flipped = i % 2 === 1;
    const x = (i * 100 - start + (flipped ? 100 : 0)) * scale;
    return <Path key={`${key}${i}`} d={VAULT} fill={fill} transform={`translate(${x} ${top}) scale(${flipped ? -scale : scale} ${scale})`} />;
  };
  return (
    <>
      {many(Math.ceil(width / (100 * far)) + 1).map((i) => bay('back', i, far, 60, height * 0.32, back))}
      {many(Math.ceil(width / (100 * near)) + 1).map((i) => bay('front', i, near, 20, 9 * near, front))}
    </>
  );
}

function Seats({ width, height, back, front, cloth }: PartProps & { cloth: string }) {
  const s = height / 250;
  const cols = Math.ceil(width / (60 * s)) + 1;
  return (
    <>
      {[0, 1, 2].map((row) =>
        many(cols).map((i) => {
          const missing = (i * 7 + row * 5) % 11 === 0 && row === 0;
          return missing ? null : (
            <Path key={`${row}-${i}`} d={ARCADE} fill={row === 0 ? back : front} transform={`translate(${(i * 60 - row * 22) * s} ${(18 + row * 76) * s}) scale(${s})`} />
          );
        }),
      )}
      {[0.16, 0.52, 0.86].map((at, i) => (
        <G key={at} transform={`translate(${width * at} ${(i % 2) * 14 * s}) scale(${s * 0.95})`}>
          <Path d={BANNER_POLE} fill={front} />
          <Path d={BANNER_CLOTH} fill={cloth} />
        </G>
      ))}
    </>
  );
}

function Stacks({ width, height, back, front, ink }: PartProps & { ink: string }) {
  const s = height / 250;
  const step = 104 * s;
  return (
    <>
      {many(Math.ceil(width / step) + 1).map((i) => {
        const near = i % 2 === 0;
        const scale = s * (near ? 1.12 : 0.92);
        return (
          <G key={i} transform={`translate(${i * step - 40 * s} ${near ? 6 * s : 46 * s}) rotate(${near ? 0 : 3}) scale(${scale})`}>
            <Path d={SHELVES} fill={near ? front : back} />
            <Path d={BOOKS} fill={ink} opacity={near ? 0.75 : 0.5} />
            <Path d={BOARDS} stroke={ink} strokeWidth={2} opacity={near ? 0.75 : 0.5} />
          </G>
        );
      })}
    </>
  );
}

function Hills({ width: w, height: h, back, front, light }: PartProps & { light: string }) {
  return (
    <>
      <Path d={`M0 ${h * 0.5} C${w * 0.18} ${h * 0.28} ${w * 0.3} ${h * 0.34} ${w * 0.46} ${h * 0.5} C${w * 0.6} ${h * 0.3} ${w * 0.8} ${h * 0.2} ${w} ${h * 0.42} V${h} H0 Z`} fill={back} />
      <Path
        d={`M0 ${h * 0.5} C${w * 0.18} ${h * 0.28} ${w * 0.3} ${h * 0.34} ${w * 0.46} ${h * 0.5} C${w * 0.6} ${h * 0.3} ${w * 0.8} ${h * 0.2} ${w} ${h * 0.42}`}
        stroke={light}
        strokeWidth={1.5}
        fill="none"
      />
      <Path
        d={`M0 ${h * 0.72} C${w * 0.22} ${h * 0.5} ${w * 0.42} ${h * 0.62} ${w * 0.62} ${h * 0.7} C${w * 0.78} ${h * 0.56} ${w * 0.9} ${h * 0.56} ${w} ${h * 0.64} V${h} H0 Z`}
        fill={front}
      />
    </>
  );
}
