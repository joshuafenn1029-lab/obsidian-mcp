/**
 * Fourteen things to put on a head. Hats are drawn around the middle of their brim, for a head 100 wide,
 * then scaled to whoever is wearing them. Face furniture hangs on the eyes and mouth instead.
 */
import type { PieceSymbol } from 'chess.js';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { BossHat, BossSkin } from '../../../types/lesson';
import { Solid, useCanvas } from '../kit';
import type { Body, HeadRoom } from './bodies';
import { SKINS } from './skins';

interface Cloth {
  fill: string;
  rim: string;
}
const GOLD: Cloth = { fill: '#A8691A', rim: '#FFE1A0' };
const FELT: Cloth = { fill: '#1E1C29', rim: '#D9D3E6' };
const RED: Cloth = { fill: '#9C2129', rim: '#FF9FA0' };
const BLUE: Cloth = { fill: '#2B3A6B', rim: '#B7C8FF' };
const GREEN: Cloth = { fill: '#27594C', rim: '#A6E6D2' };
const PURPLE: Cloth = { fill: '#3B2F66', rim: '#CDBDFF' };
const STEEL: Cloth = { fill: '#474B59', rim: '#F0EBDD' };

/** Hats that sit over the whole top of the head, so spikes, crosses and ears make room. */
const COVERS: readonly BossHat[] = ['pointed-hat', 'bandana', 'bucket-helm', 'top-hat', 'jester-cap', 'hood'];
export const covers = (hat: BossHat, piece: PieceSymbol) => COVERS.includes(hat) || (hat === 'crown' && piece === 'q');

/** How far each hat reaches above its brim. */
const RISE: Partial<Record<BossHat, number>> = { horns: 78, crown: 56, 'pointed-hat': 124, 'top-hat': 88, 'jester-cap': 92, candles: 76, bandana: 44, laurel: 50 };

/** Highest point of a dressed boss, so the whole figure can be made to fit its box. */
export function topOf(body: Body, hat: BossHat, piece: PieceSymbol): number {
  const bare = piece === 'k' ? 6 : piece === 'n' ? 4 : piece === 'q' ? 10 : body.skull.top - 2;
  const cross = piece === 'k' && covers(hat, piece) ? 20 : 0;
  if (hat === 'hood') return body.skull.top - 26 - cross;
  if (hat === 'bucket-helm') return body.skull.top - 14 - cross;
  return Math.min(bare, body.hat.y - ((RISE[hat] ?? 0) * body.hat.w) / 100 - cross);
}

const place = ({ x, y, w, tilt }: HeadRoom) => `translate(${x} ${y}) rotate(${tilt}) scale(${w / 100})`;

interface HatProps {
  hat: BossHat;
  body: Body;
  piece: PieceSymbol;
  skin: BossSkin;
}

/** The part behind the head. */
export function HatBack({ hat, body }: HatProps) {
  const { x, top, bottom, w } = body.skull;
  if (hat === 'horns') {
    return (
      <G transform={place(body.hat)}>
        <Solid light={2.4} fill="#5F5544" rim="#FFF0CE" d="M-34 12C-62 10 -86 -8 -90 -40C-92 -56 -86 -70 -76 -78C-78 -56 -66 -36 -40 -26Z" />
        <Solid light={2.4} fill="#5F5544" rim="#FFF0CE" d="M34 12C62 10 86 -8 90 -40C92 -56 86 -70 76 -78C78 -56 66 -36 40 -26Z" />
        <Path d="M-60 0L-50 -18M-76 -14L-64 -28M-85 -34L-74 -42M60 0L50 -18M76 -14L64 -28M85 -34L74 -42" stroke="#2A2418" strokeWidth={3} strokeLinecap="round" />
      </G>
    );
  }
  if (hat === 'hood') {
    const half = w * 0.68;
    return <Solid light={2.4} fill="#1B1923" rim="#8D88A0" d={`M${x + 8} ${top - 26}C${x + half * 0.8} ${top - 10} ${x + half * 1.08} ${top + 34} ${x + half} ${bottom + 12}C${x + half * 0.4} ${bottom + 24} ${x - half * 0.4} ${bottom + 24} ${x - half} ${bottom + 12}C${x - half * 1.08} ${top + 34} ${x - half * 0.6} ${top - 6} ${x + 8} ${top - 26}Z`} />;
  }
  return null;
}

/** Under the eyes: things that cover the face but leave the eyes to look out. */
export function HatMask({ hat, body }: HatProps) {
  const { fine } = useCanvas();
  const { x, top, bottom, w } = body.skull;
  const [one, two] = body.eyes;
  if (hat === 'bucket-helm') {
    const half = w * 0.55;
    const y = one!.y;
    const deep = one!.r * 1.08;
    return (
      <>
        <Solid light={2.8} fill={STEEL.fill} rim={STEEL.rim} d={`M${x - half * 0.86} ${top - 8}C${x - half * 0.5} ${top - 17} ${x + half * 0.5} ${top - 17} ${x + half * 0.86} ${top - 8}L${x + half} ${y}L${x + half * 0.9} ${bottom + 2}C${x + half * 0.4} ${bottom + 12} ${x - half * 0.4} ${bottom + 12} ${x - half * 0.9} ${bottom + 2}L${x - half} ${y}Z`} />
        <Path d={`M${x} ${top - 13}V${bottom + 8}`} stroke={STEEL.rim} strokeWidth={3} opacity={0.55} />
        <Path d={`M${x - half * 0.94} ${y - deep}H${x + half * 0.94}L${x + half * 0.96} ${y + deep}H${x - half * 0.96}Z`} fill="#0B0A10" stroke={STEEL.rim} strokeWidth={1.6} />
        {[0, 1, 2].map((i) => <Circle key={i} cx={x + half * 0.34 + i * w * 0.1} cy={bottom - 9} r={2.6} fill="#0B0A10" />)}
        {[0, 1].map((i) => <Circle key={i} cx={x + half * 0.44 + i * w * 0.1} cy={bottom - 1} r={2.6} fill="#0B0A10" />)}
        {fine && <Path d={`M${x - half * 0.7} ${top + 6}L${x - half * 0.44} ${top + 14}M${x - half * 0.62} ${bottom - 12}L${x - half * 0.4} ${bottom - 4}`} stroke="#8D92A4" strokeWidth={1.8} strokeLinecap="round" />}
      </>
    );
  }
  if (hat === 'hood') {
    const half = w * 0.6;
    const inner = w * 0.47;
    const mid = (one!.x + (two?.x ?? one!.x)) / 2;
    return (
      <>
        <Path d={`M${mid} ${top + 6}C${mid + inner * 0.9} ${top + 14} ${mid + inner} ${bottom - 10} ${mid + inner * 0.6} ${bottom + 4}H${mid - inner * 0.6}C${mid - inner} ${bottom - 10} ${mid - inner * 0.9} ${top + 14} ${mid} ${top + 6}Z`} fill="#050409" opacity={0.62} />
        <Path fillRule="evenodd" fill="#A9A3BC" d={`M${x + 6} ${top - 20}C${x + half * 0.9} ${top - 6} ${x + half * 1.12} ${top + 36} ${x + half} ${bottom + 14}L${mid + inner * 0.62} ${bottom + 10}C${mid + inner * 1.08} ${bottom - 14} ${mid + inner} ${top + 16} ${mid} ${top + 7}C${mid - inner} ${top + 16} ${mid - inner * 1.08} ${bottom - 14} ${mid - inner * 0.62} ${bottom + 10}L${x - half} ${bottom + 14}C${x - half * 1.12} ${top + 36} ${x - half * 0.7} ${top - 2} ${x + 6} ${top - 20}Z`} />
        <Path fillRule="evenodd" fill="#2C2937" transform="translate(2.4 1.8)" d={`M${x + 6} ${top - 20}C${x + half * 0.9} ${top - 6} ${x + half * 1.12} ${top + 36} ${x + half} ${bottom + 14}L${mid + inner * 0.62} ${bottom + 10}C${mid + inner * 1.08} ${bottom - 14} ${mid + inner} ${top + 16} ${mid} ${top + 7}C${mid - inner} ${top + 16} ${mid - inner * 1.08} ${bottom - 14} ${mid - inner * 0.62} ${bottom + 10}L${x - half} ${bottom + 14}C${x - half * 1.12} ${top + 36} ${x - half * 0.7} ${top - 2} ${x + 6} ${top - 20}Z`} />
        {fine && <Path d={`M${x - half * 0.7} ${bottom}C${x - half * 0.9} ${top + 50} ${x - half * 0.76} ${top + 24} ${x - half * 0.4} ${top + 4}M${x + half * 0.84} ${bottom}C${x + half * 0.96} ${top + 50} ${x + half * 0.84} ${top + 24} ${x + half * 0.5} ${top + 4}`} stroke="#5A556E" strokeWidth={1.6} strokeLinecap="round" fill="none" />}
      </>
    );
  }
  return null;
}

/** Everything on top of the face. */
export function HatFront({ hat, body, piece, skin }: HatProps) {
  const { fine } = useCanvas();
  const { rim } = SKINS[skin];
  const [one, two] = body.eyes;
  const at = place(body.hat);
  switch (hat) {
    case 'crown': return (
      <G transform={at}>
        <Solid light={3} fill={GOLD.fill} rim={GOLD.rim} d="M-46 6L-54 -40L-30 -20L-16 -54L0 -22L16 -54L30 -20L54 -40L46 6C28 15 -28 15 -46 6Z" />
        {[[-54, -42], [-16, -56], [16, -56], [54, -42]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={5} fill={GOLD.rim} />)}
        <Path d="M-47 -3C-28 6 28 6 47 -3" stroke={GOLD.rim} strokeWidth={2.6} fill="none" opacity={0.7} />
        <Path d="M0 -8L6 0L0 8L-6 0Z" fill="#B3262E" />
        {fine && <Path d="M-26 -8L-21 -2L-26 4L-31 -2ZM26 -8L31 -2L26 4L21 -2Z" fill="#4FA08B" />}
      </G>
    );
    case 'pointed-hat': return (
      <G transform={at}>
        <Solid light={3} fill={PURPLE.fill} rim={PURPLE.rim} d="M-46 0C-34 -44 -20 -80 -2 -106C8 -120 28 -124 42 -112C28 -110 24 -100 28 -88C34 -56 40 -28 46 0C24 10 -24 10 -46 0Z" />
        <Path d="M-44 -6C-22 4 22 4 44 -6L41 -22C20 -13 -20 -13 -38 -22Z" fill="#241C42" />
        <Path d="M-8 -11H8V3H-8Z" fill="none" stroke={GOLD.rim} strokeWidth={3} />
        {fine && <Path d="M-14 -62H-4V-52H-14ZM-4 -52H6V-42H-4ZM6 -62H-4V-72H6ZM6 -62H16V-52H6Z" fill={PURPLE.rim} opacity={0.5} />}
        <Solid light={2.6} fill="#2E2452" rim={PURPLE.rim} d="M-82 6C-78 -4 -46 -6 -44 -3C-24 6 24 6 44 -3C46 -6 78 -4 82 6C70 18 30 20 0 20C-30 20 -70 18 -82 6Z" />
      </G>
    );
    case 'bandana': {
      const cloth = skin === 'wax' ? BLUE : RED;
      return (
        <G transform={at}>
          <Solid light={2.4} fill={cloth.fill} rim={cloth.rim} d="M46 2C58 -10 74 -12 92 -4C80 4 66 10 52 12ZM48 8C62 12 72 24 76 40C62 36 50 26 44 14Z" />
          <Solid light={2.8} fill={cloth.fill} rim={cloth.rim} d="M-52 14C-60 -16 -42 -40 0 -42C42 -40 60 -16 52 14C30 2 -30 2 -52 14Z" />
          <Circle cx={50} cy={7} r={8} fill={cloth.fill} stroke={cloth.rim} strokeWidth={2} />
          {[[-34, -12], [-16, -26], [6, -14], [24, -28], [34, -8], [-8, -4]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={3.4} fill={cloth.rim} opacity={0.75} />)}
        </G>
      );
    }
    case 'top-hat': return (
      <G transform={at}>
        <Solid light={3} fill={FELT.fill} rim={FELT.rim} d="M-40 0L-47 -74C-24 -86 24 -86 47 -74L40 0C20 8 -20 8 -40 0Z" />
        <Path d="M-41 -6C-20 3 20 3 41 -6L42.5 -24C20 -14 -20 -14 -42.5 -24Z" fill={skin === 'wax' ? '#2B3A6B' : '#8E1F27'} />
        {fine && <Path d="M-34 -70L-29 -30M20 -46L30 -42M22 -40L28 -50" stroke="#6E697F" strokeWidth={2} strokeLinecap="round" />}
        <Solid light={2.8} fill={FELT.fill} rim={FELT.rim} d="M-70 2C-72 -8 -46 -8 -40 -3C-20 6 20 6 40 -3C46 -8 72 -8 70 2C60 14 26 16 0 16C-26 16 -60 14 -70 2Z" />
      </G>
    );
    case 'jester-cap': return (
      <G transform={at}>
        <Solid light={2.8} fill={RED.fill} rim={RED.rim} d="M-50 10C-52 -14 -58 -28 -72 -30C-86 -30 -90 -16 -86 -4C-104 -20 -98 -54 -72 -60C-48 -64 -30 -50 -20 -36L-4 6Z" />
        <Solid light={2.8} fill={GREEN.fill} rim={GREEN.rim} d="M50 10C52 -14 58 -28 72 -30C86 -30 90 -16 86 -4C104 -20 98 -54 72 -60C48 -64 30 -50 20 -36L4 6Z" />
        <Solid light={2.8} fill={PURPLE.fill} rim={PURPLE.rim} d="M-26 4C-28 -34 -18 -70 10 -86C4 -72 10 -62 20 -54C28 -38 28 -16 26 4Z" />
        <Solid light={2.4} fill={GOLD.fill} rim={GOLD.rim} d="M-52 12C-52 2 -46 -2 -40 0C-24 8 24 8 40 0C46 -2 52 2 52 12C34 22 -34 22 -52 12Z" />
        {[[-86, 1], [86, 1], [12, -88]].map(([x, y]) => <G key={x}><Circle cx={x} cy={y} r={7} fill={GOLD.rim} /><Circle cx={x! + 1} cy={y! + 1} r={5.6} fill={GOLD.fill} /></G>)}
      </G>
    );
    case 'laurel': return (
      <G transform={at}>
        {[-1, 1].map((side) => (
          <G key={side} transform={side === 1 ? undefined : 'scale(-1 1)'}>
            <Path d="M8 -30C34 -32 52 -16 56 10" stroke="#5E6E33" strokeWidth={3} fill="none" />
            {[[14, -33, -8], [28, -31, 12], [41, -24, 34], [51, -12, 58], [57, 3, 80]].map(([x, y, turn]) => (
              <G key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
                <Path d="M0 0C4 -10 14 -14 22 -12C20 -4 10 2 0 0Z" fill="#E4EDB0" />
                <Path d="M1.5 0C5 -8 14 -12 22 -11C20 -4 10 2 1.5 0Z" fill="#71853C" />
                <Path d="M0 1C6 8 14 10 20 7C16 1 8 -1 0 1Z" fill="#4E5F2A" />
              </G>
            ))}
          </G>
        ))}
        <Circle cx={0} cy={-31} r={4.5} fill={GOLD.rim} />
      </G>
    );
    case 'candles': return (
      <G transform={at}>
        <Path d="M-52 2C-46 -10 -30 -8 -22 -10H22C32 -8 46 -10 52 2C50 10 44 8 42 14C40 20 34 18 34 10C24 4 14 8 12 16C10 22 4 20 4 12C-8 4 -18 8 -22 14C-24 20 -30 18 -30 10C-38 4 -46 14 -52 2Z" fill="#F4E9CC" />
        <Path d="M-49 4C-44 -7 -30 -5 -22 -7H22C32 -5 46 -7 51 4C48 9 43 8 41 13C39 17 35 16 35 9C24 4 14 8 12 14C10 18 5 17 5 11C-8 4 -18 8 -21 12C-24 17 -29 16 -29 9C-38 5 -44 12 -49 4Z" fill="#CFBF97" />
        {CANDLES.map(([x, top, half]) => <Solid key={x} light={2} fill="#D8CAA4" rim="#FFF9E6" d={`M${x - half} -4V${top}C${x - half * 0.4} ${top - 3} ${x + half * 0.4} ${top - 3} ${x + half} ${top}V-4Z`} />)}
      </G>
    );
    case 'moustache': {
      const { x, y, w } = body.mouth;
      const s = w / 23;
      return (
        <G transform={`translate(${x} ${y - w * 0.36}) scale(${s})`}>
          <Path d="M0 -5C-10 -16 -28 -16 -37 -5C-43 3 -54 3 -60 -8C-63 10 -48 24 -31 20C-16 17 -6 9 0 3C6 9 16 17 31 20C48 24 63 10 60 -8C54 3 43 3 37 -5C28 -16 10 -16 0 -5Z" fill="#FFF7E4" />
          <Path d="M1 -3C-9 -13 -27 -13 -35 -3C-42 6 -53 6 -58 -1C-58 11 -46 21 -31 18C-16 15 -6 8 1 2C7 8 17 15 32 18C47 21 60 11 59 -1C54 6 43 6 37 -3C29 -13 11 -13 1 -3Z" fill={SKINS[skin].hair} />
          {fine && <Path d="M-10 0C-20 -4 -30 4 -40 9M10 0C20 -4 30 4 40 9" stroke="#FFF7E4" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.6} />}
        </G>
      );
    }
    case 'eyepatch': {
      // Seen from the side a horse has one eye to show, so he wears it pushed up, for the look.
      const { x, y, r } = piece === 'n' ? { x: one!.x + 14, y: one!.y - 26, r: 9 } : two!;
      const { top, w, x: mid } = body.skull;
      const strap = piece === 'n' ? `M${x - 8} ${y + 2}L${x - 26} ${y + 14}M${x + 8} ${y + 2}L${x + 24} ${y + 14}` : `M${x - r * 0.8} ${y - r * 0.9}L${mid - w * 0.42} ${top + 12}M${x + r} ${y - r * 0.2}L${mid + w * 0.49} ${y + r * 0.5}`;
      return (
        <>
          <Path d={strap} stroke="#0B0A10" strokeWidth={r * 0.44} strokeLinecap="round" />
          <Path d={`M${x - r * 1.42} ${y - r * 0.95}C${x - r * 0.5} ${y - r * 1.35} ${x + r * 0.5} ${y - r * 1.35} ${x + r * 1.42} ${y - r * 0.95}C${x + r * 1.5} ${y + r * 0.7} ${x + r * 0.6} ${y + r * 1.5} ${x} ${y + r * 1.5}C${x - r * 0.6} ${y + r * 1.5} ${x - r * 1.5} ${y + r * 0.7} ${x - r * 1.42} ${y - r * 0.95}Z`} fill="#0F0D14" stroke={rim} strokeWidth={r * 0.16} />
          <Path d={`M${x - r * 0.45} ${y - r * 0.35}L${x + r * 0.45} ${y + r * 0.55}M${x + r * 0.45} ${y - r * 0.35}L${x - r * 0.45} ${y + r * 0.55}`} stroke={rim} strokeWidth={r * 0.2} strokeLinecap="round" opacity={0.75} />
        </>
      );
    }
    case 'monocle': {
      const { x, y, r } = two ?? one!;
      return (
        <>
          <Path d={`M${x + r * 1.2} ${y + r}C${x + r * 2.2} ${y + r * 3} ${x + r * 1.8} ${y + r * 4.5} ${x + r * 0.6} ${y + r * 5.5}`} stroke={GOLD.rim} strokeWidth={r * 0.18} strokeDasharray={`${r * 0.12} ${r * 0.34}`} strokeLinecap="round" fill="none" />
          <Circle cx={x} cy={y} r={r * 1.55} fill="#FFFFFF" fillOpacity={0.12} stroke={GOLD.rim} strokeWidth={r * 0.32} />
          <Path d={`M${x - r * 0.98} ${y - r * 0.6}C${x - r * 0.7} ${y - r * 1.08} ${x - r * 0.3} ${y - r * 1.22} ${x} ${y - r * 1.22}`} stroke="#FFFFFF" strokeWidth={r * 0.22} strokeLinecap="round" fill="none" />
        </>
      );
    }
    default: return null;
  }
}

/** x, top and half width of each candle. */
export const CANDLES: readonly (readonly [number, number, number])[] = [[-36, -26, 7], [-14, -46, 8], [11, -34, 7.5], [34, -20, 7]];

/** A king keeps his cross whatever he puts on: it pokes out of the top. */
export function Finial({ hat, body, piece, skin }: HatProps) {
  if (piece !== 'k' || !covers(hat, piece)) return null;
  const { x, y, w, tilt } = body.hat;
  const s = w / 100;
  const turn = (tilt * Math.PI) / 180;
  const [dx, dy] = ({ 'pointed-hat': [18, -117], 'top-hat': [0, -80], bandana: [0, -38], 'jester-cap': [6, -78] } as Partial<Record<BossHat, [number, number]>>)[hat] ?? [0, 0];
  const point = hat === 'hood' ? [body.skull.x + 6, body.skull.top - 16] : hat === 'bucket-helm' ? [body.skull.x, body.skull.top - 12]
    : [x + s * (dx * Math.cos(turn) - dy * Math.sin(turn)), y + s * (dx * Math.sin(turn) + dy * Math.cos(turn))];
  return (
    <G transform={`translate(${point[0]} ${point[1]}) rotate(${hat === 'pointed-hat' ? 12 : tilt})`}>
      <Solid light={1.8} fill={SKINS[skin].body[0]} rim={SKINS[skin].rim} d="M-4 4V-8H-12V-16H-4V-24H4V-16H12V-8H4V4Z" />
    </G>
  );
}

/** Candle flames, drawn apart so they can flicker. */
export function Flames({ body }: { body: Body }) {
  return (
    <G transform={place(body.hat)}>
      {CANDLES.map(([x, top]) => (
        <G key={x} transform={`translate(${x} ${top})`}>
          <Ellipse cx={0} cy={-14} rx={13} ry={17} fill="#FFB84D" opacity={0.26} />
          <Path d="M0 -30C6 -20 8 -15 8 -10C8 -5 4 -2 0 -2C-4 -2 -8 -5 -8 -10C-8 -15 -6 -20 0 -30Z" fill="#F2A93B" />
          <Path d="M0 -18C3 -13 4 -11 4 -8C4 -5 2 -3 0 -3C-2 -3 -4 -5 -4 -8C-4 -11 -3 -13 0 -18Z" fill="#FFF6DC" />
        </G>
      ))}
    </G>
  );
}
