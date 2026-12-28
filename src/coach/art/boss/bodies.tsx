/**
 * Six bodies. A boss should be recognisable as its chess piece from across the room, and as somebody
 * with opinions from up close. Everything stands on y = 196 around x = 100.
 */
import type { PieceSymbol } from 'chess.js';
import { Circle, Ellipse, Path } from 'react-native-svg';
import type { EyeSpot, MouthSpot } from '../face';
import type { Pt } from '../feather';
import { Solid, useCanvas, type Frame } from '../kit';
import type { Skin } from './skins';

export interface HeadRoom {
  /** Middle of the line a hat's brim sits on. */
  x: number;
  y: number;
  /** Width of the head along that line. */
  w: number;
  tilt: number;
}

export interface Body {
  foot: string;
  torso: string;
  head: string;
  /** Used instead of `head` under hats that would fight with it. */
  under?: string;
  /** Behind the head: collars and manes. Moves with the torso. */
  behind?: string;
  neck: Pt;
  eyes: readonly EyeSpot[];
  mouth: MouthSpot;
  hat: HeadRoom;
  /** Top, bottom, middle and width of the whole head, for hoods and helms. */
  skull: { x: number; top: number; bottom: number; w: number };
  /** The striking arm: shoulder, degrees and height from rest to fully wound up, degrees at the end of the blow. */
  arm: { at: Pt; raise: number; lift: number; slam: number; frame: Frame };
}

const FOOT = 'M36 186C36 181 40 178 46 178H154C160 178 164 181 164 186L167 191C168 195 165 197 161 197H39C35 197 32 195 33 191Z';

export const BODIES: Record<PieceSymbol, Body> = {
  p: {
    foot: FOOT,
    torso: 'M72 118C70 142 52 158 45 180H155C148 158 130 142 128 118Z',
    head: 'M100 34C128 34 148 52 151 78C154 106 134 124 100 124C66 124 46 106 49 78C52 52 72 34 100 34Z',
    neck: [100, 122],
    eyes: [{ x: 80, y: 82, r: 12.5, inner: 1 }, { x: 121, y: 82, r: 12.5, inner: -1 }],
    mouth: { x: 101, y: 107, w: 17 },
    hat: { x: 100, y: 55, w: 86, tilt: -5 },
    skull: { x: 100, top: 34, bottom: 124, w: 102 },
    arm: { at: [142, 142], raise: -118, lift: 30, slam: 34, frame: [122, 120, 62, 64] },
  },
  r: {
    foot: FOOT,
    torso: 'M60 112C62 138 56 160 45 180H155C144 160 138 138 140 112Z',
    head: 'M40 32H68V46H86V32H114V46H132V32H160V66C160 74 152 78 148 84C143 93 142 104 142 118H58C58 104 57 93 52 84C48 78 40 74 40 66Z',
    under: 'M66 42H134C149 42 156 52 156 66C156 74 151 78 148 84C143 93 142 104 142 118H58C58 104 57 93 52 84C48 78 44 74 44 66C44 52 51 42 66 42Z',
    neck: [100, 118],
    eyes: [{ x: 79, y: 80, r: 12, inner: 1 }, { x: 121, y: 80, r: 12, inner: -1 }],
    mouth: { x: 100, y: 104, w: 17 },
    hat: { x: 100, y: 45, w: 100, tilt: 3 },
    skull: { x: 100, top: 34, bottom: 118, w: 112 },
    arm: { at: [148, 136], raise: -138, lift: 0, slam: 34, frame: [130, 122, 50, 60] },
  },
  b: {
    foot: 'M48 186C48 181 52 178 57 178H143C148 178 152 181 152 186L155 191C156 195 153 197 149 197H51C47 197 44 195 45 191Z',
    torso: 'M80 108C82 136 66 160 56 180H144C134 160 118 136 120 108Z',
    head: 'M100 16C106 16 108 21 106 25C122 38 137 58 138 82C139 102 122 114 100 114C78 114 61 102 62 82C63 58 78 38 94 25C92 21 94 16 100 16Z',
    neck: [100, 112],
    eyes: [{ x: 84, y: 82, r: 11, inner: 1 }, { x: 117, y: 82, r: 11, inner: -1 }],
    mouth: { x: 101, y: 101, w: 13 },
    hat: { x: 100, y: 46, w: 58, tilt: -3 },
    skull: { x: 100, top: 26, bottom: 114, w: 78 },
    arm: { at: [128, 134], raise: 17, lift: 24, slam: -46, frame: [112, 38, 72, 160] },
  },
  q: {
    foot: FOOT,
    torso: 'M86 108C88 126 90 136 86 146C76 160 54 166 42 182H158C146 166 124 160 114 146C110 136 112 126 114 108Z',
    head: 'M56 26C57 23 61 22 63 25L74 44L80 20C80 16 86 15 87 20L94 41L97 15C97 10 103 10 103 15L106 41L113 20C114 15 120 16 120 20L126 44L137 25C139 22 143 23 144 26C142 44 136 54 134 70C134 98 122 113 100 113C78 113 66 98 66 70C64 54 58 44 56 26Z',
    under: 'M100 34C122 34 136 48 135 72C134 98 122 113 100 113C78 113 66 98 65 72C64 48 78 34 100 34Z',
    behind: 'M100 126C62 126 34 104 28 74C26 66 34 64 38 70C50 86 70 92 100 92C130 92 150 86 162 70C166 64 174 66 172 74C166 104 138 126 100 126Z',
    neck: [100, 112],
    eyes: [{ x: 84, y: 77, r: 10.5, inner: 1 }, { x: 117, y: 77, r: 10.5, inner: -1 }],
    mouth: { x: 100.5, y: 98, w: 11.5 },
    hat: { x: 100, y: 50, w: 66, tilt: 6 },
    skull: { x: 100, top: 34, bottom: 113, w: 74 },
    arm: { at: [122, 134], raise: 22, lift: 20, slam: -58, frame: [102, 52, 78, 134] },
  },
  k: {
    foot: 'M30 186C30 181 34 178 40 178H160C166 178 170 181 170 186L173 191C174 195 171 197 167 197H33C29 197 26 195 27 191Z',
    torso: 'M64 104C44 114 38 148 37 180H163C162 148 156 114 136 104Z',
    head: 'M52 46C54 36 76 30 100 30C124 30 146 36 148 46C147 62 138 74 136 88C134 104 122 113 100 113C78 113 66 104 64 88C62 74 53 62 52 46Z',
    neck: [100, 110],
    eyes: [{ x: 82, y: 78, r: 11.5, inner: 1 }, { x: 118, y: 78, r: 11.5, inner: -1 }],
    mouth: { x: 100, y: 103, w: 13.5 },
    hat: { x: 100, y: 46, w: 90, tilt: 4 },
    skull: { x: 100, top: 30, bottom: 113, w: 98 },
    arm: { at: [146, 134], raise: 24, lift: 26, slam: -58, frame: [128, 50, 58, 144] },
  },
  n: {
    foot: FOOT,
    torso: 'M58 180C58 160 82 140 78 118L106 60C140 70 156 118 148 180Z',
    head: 'M118 40C104 30 84 34 70 48C54 62 36 76 22 90C13 99 14 112 25 115C34 117 44 112 54 112C62 122 82 126 98 119C118 110 130 86 128 64C127 53 124 45 118 40Z',
    neck: [112, 104],
    eyes: [{ x: 80, y: 72, r: 13, inner: -1 }],
    mouth: { x: 37, y: 105, w: 11 },
    hat: { x: 106, y: 40, w: 54, tilt: 16 },
    skull: { x: 84, top: 32, bottom: 120, w: 92 },
    arm: { at: [78, 150], raise: 62, lift: 0, slam: -16, frame: [32, 132, 68, 62] },
  },
};

/** What is behind the head and moves with it: a king's cross, a horse's ears and mane. */
export function BehindHead({ piece, skin, fill, covered }: { piece: PieceSymbol; skin: Skin; fill: string; covered: boolean }) {
  const solid = { fill, rim: skin.rim } as const;
  switch (piece) {
    case 'k': return covered ? null : <Solid {...solid} light={1.8} d="M95 34V24H86V15H95V6H105V15H114V24H105V34Z" />;
    case 'n': return (
      <>
        <Solid {...solid} light={2} d="M116 38C138 30 148 40 142 48C160 46 166 58 156 64C172 68 172 82 160 84C172 92 170 104 158 104C166 114 162 124 150 122C156 132 150 142 140 138L122 100Z" />
        {!covered && <Solid {...solid} light={1.8} d="M94 38C90 24 94 12 102 6C112 14 116 28 112 42ZM110 42C110 28 116 18 126 14C132 24 132 38 126 48Z" />}
      </>
    );
    default: return null;
  }
}

/** Features on the torso: collars, sleeves, buttons. */
export function TorsoDetail({ piece, skin, fill }: { piece: PieceSymbol; skin: Skin; fill: string }) {
  const { fine } = useCanvas();
  const line = { stroke: skin.line, strokeWidth: 1.4, strokeLinecap: 'round', fill: 'none', opacity: 0.8 } as const;
  switch (piece) {
    case 'p': return (
      <>
        <Solid fill={skin.deep} rim={skin.rim} light={2} d="M54 126C54 118 74 114 100 114C126 114 146 118 146 126C146 135 126 140 100 140C74 140 54 135 54 126Z" />
        <Solid fill={fill} rim={skin.rim} light={2} d="M44 146C54 142 64 150 63 160C62 170 50 174 42 168C34 162 35 150 44 146Z" />
        {fine && <Path d="M82 146C78 158 72 168 68 176M100 148V176M118 146C122 158 128 168 132 176" {...line} />}
      </>
    );
    case 'r': return (
      <>
        <Solid fill={skin.deep} rim={skin.rim} light={2} d="M52 116C52 111 56 109 61 109H139C144 109 148 111 148 116C148 122 144 125 139 125H61C56 125 52 122 52 116Z" />
        <Solid fill={fill} rim={skin.rim} light={2} d="M34 142H60V168H34Z" />
        {fine && <Path d="M64 138H136M60 154H140M54 168H146M82 126V138M112 126V138M96 138V154M126 138V154M76 154V168M108 154V168" {...line} opacity={0.5} />}
      </>
    );
    case 'b': return (
      <>
        <Solid fill={skin.deep} rim={skin.rim} light={1.8} d="M68 114C68 108 82 105 100 105C118 105 132 108 132 114C132 121 118 125 100 125C82 125 68 121 68 114Z" />
        <Path d="M92 124L94 180H106L108 124Z" fill={skin.rim} opacity={0.18} />
        {[136, 148, 160].map((y) => <Circle key={y} cx={100} cy={y} r={2.6} fill={skin.rim} opacity={0.7} />)}
        <Solid fill={fill} rim={skin.rim} light={2} d="M76 126C62 134 54 152 56 164C64 170 76 168 84 160C84 148 84 136 76 126Z" />
        {fine && <Path d="M80 150C76 162 70 172 66 178M122 150C126 162 130 172 134 178" {...line} />}
      </>
    );
    case 'q': return (
      <>
        <Path d="M88 120C94 124 106 124 112 120" stroke={skin.rim} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        <Circle cx={100} cy={128} r={3.6} fill={skin.rim} />
        {fine && <Path d="M92 150C84 162 70 170 62 178M100 150V178M108 150C116 162 130 170 138 178M90 146C96 149 104 149 110 146" {...line} />}
        <Solid fill={fill} rim={skin.rim} light={1.8} d="M88 124C74 128 62 140 58 152C62 158 70 156 74 150C80 142 86 138 90 136Z" />
      </>
    );
    case 'k': return (
      <>
        <Path d="M56 112C70 128 130 128 144 112C154 122 156 140 148 148C120 164 80 164 52 148C44 140 46 122 56 112Z" fill={skin.rim} />
        <Path d="M58 115C72 131 131 131 145 115C154 124 156 140 149 149C121 165 82 165 54 149C47 141 48 125 58 115Z" fill={skin.hair} />
        {[[66, 138], [80, 148], [100, 152], [120, 148], [134, 138]].map(([x, y]) => <Path key={x} d={`M${x} ${y! - 4}L${x! + 2.5} ${y! + 4}H${x! - 2.5}Z`} fill={skin.deep} />)}
        {fine && <Path d="M70 160C66 168 64 174 62 178M100 164V178M130 160C134 168 136 174 138 178" {...line} />}
      </>
    );
    case 'n': return (
      <>
        <Solid fill={skin.deep} rim={skin.rim} light={2} d="M70 140C88 130 122 132 146 146L149 160C124 146 88 146 62 158Z" />
        {fine && <Path d="M84 164C84 170 82 176 80 180M104 160V180M126 164C128 170 130 176 130 180" {...line} />}
        <Circle cx={104} cy={146} r={4.6} fill={skin.rim} />
        <Circle cx={105} cy={147} r={3} fill={skin.deep} />
      </>
    );
  }
}

/** Features on the head, under the eyes. */
export function HeadDetail({ piece, skin }: { piece: PieceSymbol; skin: Skin }) {
  const { fine } = useCanvas();
  const line = { stroke: skin.line, strokeWidth: 1.5, strokeLinecap: 'round', fill: 'none', opacity: 0.85 } as const;
  switch (piece) {
    case 'p': return fine ? <Path d="M60 98C62 108 70 116 80 119M140 98C138 108 130 116 120 119" {...line} /> : null;
    case 'r': return (
      <>
        <Path d="M50 60H150" stroke={skin.deep} strokeWidth={3} opacity={0.7} />
        {fine && <Path d="M62 50V60M100 50V60M138 50V60M54 72H62M140 72H148M64 96H72M130 96H138" {...line} opacity={0.6} />}
      </>
    );
    case 'b': return <Path d="M107 34L128 60L121 65L101 39Z" fill={skin.deep} stroke={skin.rim} strokeWidth={1.2} strokeOpacity={0.6} />;
    case 'q': return (
      <>
        <Path d="M69 58C82 64 118 64 131 58" stroke={skin.rim} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.7} />
        <Path d="M72 70L65 66M71 76L63 75M129 70L136 66M130 76L138 75" stroke={skin.rim} strokeWidth={2.4} strokeLinecap="round" />
      </>
    );
    case 'k': return (
      <>
        <Path d="M57 58C74 65 126 65 143 58" stroke={skin.rim} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.6} />
        <Path d="M65 90C66 118 78 142 100 148C122 142 134 118 135 90C126 98 112 93 100 97C88 93 74 98 65 90Z" fill={skin.rim} opacity={0.9} />
        <Path d="M68 95C70 120 81 141 101 147C122 141 133 119 134 93C125 100 113 95 101 99C89 95 77 101 68 95Z" fill={skin.hair} />
        {fine && <Path d="M82 110C84 122 88 132 94 140M118 110C116 122 112 132 106 140M100 116V142" stroke={skin.deep} strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.6} />}
      </>
    );
    case 'n': return (
      <>
        <Ellipse cx={24} cy={97} rx={3.6} ry={5} fill={skin.deep} transform="rotate(30 24 97)" />
        {fine && <Path d="M62 58C50 68 40 78 34 86M96 100C92 110 82 114 72 110M108 74C108 84 106 92 102 100" {...line} />}
      </>
    );
  }
}

/** The arm that hits you. Drawn at rest, turned around the shoulder as the attack winds up. */
export function Arm({ piece, skin, fill }: { piece: PieceSymbol; skin: Skin; fill: string }) {
  const solid = { fill, rim: skin.rim } as const;
  switch (piece) {
    case 'p': return <Solid {...solid} light={2} d="M130 134C138 126 150 130 156 141C169 140 178 151 175 163C171 177 153 180 144 170C138 163 139 155 143 149C137 146 132 141 130 134Z" />;
    case 'r': return <Solid {...solid} light={2} d="M138 130H158V144H170V174H140V150H138Z" />;
    case 'b': return (
      <>
        <Path d="M150 190V62C150 44 172 44 172 58C172 68 160 70 158 62" stroke={skin.rim} strokeWidth={6.5} strokeLinecap="round" fill="none" />
        <Path d="M151 190V63C151 46 171 47 171 58.5C171 67 161 68 159 63" stroke={skin.deep} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <Solid {...solid} light={2} d="M122 124C138 128 152 134 158 142C158 152 150 158 142 158C130 152 122 140 120 130Z" />
      </>
    );
    case 'q': return (
      <>
        <Path d="M158 178V88" stroke={skin.rim} strokeWidth={5} strokeLinecap="round" />
        <Path d="M158.8 178V88" stroke={skin.deep} strokeWidth={2.6} strokeLinecap="round" />
        <Path d="M158 90L145 73L154 75L158 60L162 75L171 73Z" fill={skin.rim} />
        <Circle cx={158} cy={81} r={3.4} fill={skin.deep} />
        <Solid {...solid} light={1.8} d="M112 122C130 125 148 132 161 140C166 147 160 154 153 152C136 149 120 142 110 134Z" />
      </>
    );
    case 'k': return (
      <>
        <Path d="M164 184L164 96" stroke={skin.rim} strokeWidth={7} strokeLinecap="round" />
        <Path d="M165 184L165 96" stroke={skin.deep} strokeWidth={4} strokeLinecap="round" />
        <Circle cx={164} cy={84} r={14} fill={skin.rim} />
        <Circle cx={165.5} cy={85.5} r={12.6} fill={fill} />
        <Path d="M164 70V60M159 65H169" stroke={skin.rim} strokeWidth={4} strokeLinecap="round" />
        <Path d="M151 86C158 90 170 90 177 86" stroke={skin.rim} strokeWidth={2.4} fill="none" />
        <Solid {...solid} light={2} d="M138 120C152 122 166 132 174 144C174 156 164 162 156 160C146 152 138 138 136 128Z" />
      </>
    );
    case 'n': return <Solid {...solid} light={2} d="M88 144C74 140 58 146 50 158C44 168 44 176 40 184L58 188C62 178 64 170 72 166C82 166 90 160 92 152Z" />;
  }
}
