/** Eight materials. Each has its own light and its own damage. */
import type { ReactNode } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';
import type { BossSkin } from '../../../types/lesson';
import { useCanvas, useInkId } from '../kit';

export interface Skin {
  /** Silhouette, top to bottom. */
  body: readonly [string, string];
  /** Collars, inside of mouths, things in shadow. */
  deep: string;
  rim: string;
  line: string;
  /** Beards, ermine, moustaches. */
  hair: string;
  /** The one thing that glows. */
  eye: string;
  glow: string;
  pupil: string;
}

export const SKINS: Record<BossSkin, Skin> = {
  stone: { body: ['#62606B', '#1F1E25'], deep: '#17161B', rim: '#E2DCCB', line: '#87848F', hair: '#8B8794', eye: '#FFE2A0', glow: '#FFB84D', pupil: '#1A1410' },
  rust: { body: ['#7C4128', '#23130F'], deep: '#1A0D0A', rim: '#FFB787', line: '#B4623A', hair: '#A85A34', eye: '#FFF0C9', glow: '#FFC46B', pupil: '#2A100A' },
  wax: { body: ['#96272F', '#2E0A10'], deep: '#24070B', rim: '#FF9C9C', line: '#C9484F', hair: '#C9484F', eye: '#FFF1D6', glow: '#FFCB73', pupil: '#2C070B' },
  bone: { body: ['#A2977F', '#3A3429'], deep: '#1D1914', rim: '#FFF6DF', line: '#6B6250', hair: '#D9CFB4', eye: '#C9F4FF', glow: '#6FD3F5', pupil: '#0F2530' },
  verdigris: { body: ['#36796B', '#0E2A25'], deep: '#0A1E1A', rim: '#B5F2DF', line: '#5FAE9A', hair: '#5FAE9A', eye: '#FFF2B8', glow: '#F2C64E', pupil: '#0C2620' },
  ink: { body: ['#31345F', '#0A0A16'], deep: '#06060D', rim: '#A6B1FF', line: '#5A60A0', hair: '#5A60A0', eye: '#FFFFFF', glow: '#B9C6FF', pupil: '#0A0A18' },
  ember: { body: ['#4A2A24', '#140A09'], deep: '#0E0605', rim: '#FFA862', line: '#FF7A2F', hair: '#7E3A20', eye: '#FFE08A', glow: '#FF6A22', pupil: '#3A0D04' },
  moonlit: { body: ['#71809F', '#222A40'], deep: '#141A2B', rim: '#F2F7FF', line: '#A9BADB', hair: '#A9BADB', eye: '#F4FBFF', glow: '#A9D2FF', pupil: '#16203A' },
};

/** Roused by the second phase: same material, hotter light. */
export const roused = (skin: Skin): Skin => ({ ...skin, eye: '#FFE9B0', glow: '#FF5A2E', rim: '#FFC08A', pupil: '#3A0A06' });

const CRACKS = 'M62 58L70 68L66 78L76 88M140 48L132 60L138 70L130 78M72 138L80 148L76 158L86 168M132 132L124 144L130 156L122 170M104 62L100 70L106 76';

/** Marks that belong to the material, kept inside `inside` (one or more outlines). */
export function Marks({ skin, inside, children }: { skin: BossSkin; inside: string; children?: ReactNode }) {
  const id = useInkId();
  const { fine } = useCanvas();
  const { line, rim } = SKINS[skin];
  const stroke = { stroke: line, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const art = () => {
    switch (skin) {
      case 'stone': return (
        <>
          <Path d={CRACKS} {...stroke} strokeWidth={fine ? 1.6 : 2.6} opacity={0.85} />
          {fine && <Path d="M48 84H60M142 96H156M54 172H70M130 174H148M88 128H100M112 116H122" {...stroke} strokeWidth={1.4} opacity={0.5} />}
          {fine && <Path d="M150 74L144 82L152 88ZM50 108L58 114L48 120ZM118 158L126 160L120 168Z" fill="#15141A" opacity={0.5} />}
        </>
      );
      case 'rust': return (
        <>
          <Path d="M44 60C56 52 68 62 62 74C54 84 40 76 44 60ZM128 40C142 38 150 52 140 60C130 66 120 52 128 40ZM118 146C134 140 148 152 138 166C124 176 110 160 118 146ZM60 150C70 146 78 156 70 164C60 170 52 158 60 150Z" fill={line} opacity={0.4} />
          {fine && <Path d="M58 74V92M64 70V82M134 60V80M130 166V182M66 164V180M140 58V70" {...stroke} strokeWidth={1.8} opacity={0.6} />}
          {[[74, 46], [146, 92], [90, 164], [106, 142], [54, 122]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.4} fill="#160B08" opacity={0.7} />)}
        </>
      );
      case 'wax': return (
        <>
          <Path d="M56 48C60 44 66 46 66 54V72C66 78 60 78 60 72V60C60 54 54 54 56 48ZM132 42C138 38 144 42 144 50V78C144 85 137 85 137 78V60C137 54 128 50 132 42ZM76 126C80 122 86 124 86 132V146C86 152 80 152 80 146V138ZM122 128C128 124 132 128 132 136V158C132 164 126 164 126 158V140Z" fill={rim} opacity={0.32} />
          {fine && <Path d="M62 50V56M139 46V54M83 128V134M129 130V138" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.6} />}
        </>
      );
      case 'bone': return (
        <>
          <Path d="M100 38L96 46L102 52L97 60M56 92C64 90 68 96 64 102M146 88C138 88 134 94 138 100M88 150L94 146L100 151L106 146L112 150" {...stroke} strokeWidth={fine ? 1.7 : 2.6} />
          {fine && <Path d="M60 60C58 72 58 84 62 96M140 62C142 74 142 86 138 98M66 142C62 156 58 168 56 178M134 142C138 156 142 168 144 178M100 156V180" {...stroke} strokeWidth={1.2} opacity={0.6} />}
        </>
      );
      case 'verdigris': return (
        <>
          <Path d="M46 72C60 60 74 70 70 84C62 96 44 90 46 72ZM126 44C142 40 156 56 146 70C132 78 120 60 126 44ZM76 144C90 138 100 150 92 162C80 170 66 158 76 144ZM126 158C136 154 146 162 140 172C132 178 120 168 126 158Z" fill="#8FE0CB" opacity={0.26} />
          {fine && <Path d="M54 88V106M62 90V100M136 74V96M144 68V80M84 164V180M132 172V182" stroke="#8FE0CB" strokeWidth={2} strokeLinecap="round" opacity={0.42} />}
        </>
      );
      case 'ink': return (
        <>
          <Path d="M56 60C54 74 58 86 64 94" stroke={rim} strokeWidth={fine ? 3 : 4} strokeLinecap="round" fill="none" opacity={0.5} />
          <Path d="M60 128C54 146 48 164 46 180M52 176C60 168 66 176 74 170C84 164 92 178 104 172C116 166 126 178 140 170C148 166 152 174 156 178V200H44Z" fill="#05050B" opacity={0.65} />
          {fine && <Circle cx={60} cy={52} r={2.6} fill={rim} opacity={0.7} />}
        </>
      );
      case 'ember': return (
        <>
          <Path d={CRACKS} stroke="#FF5A1F" strokeWidth={fine ? 4.6 : 6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.42} />
          <Path d={CRACKS} stroke="#FFC46B" strokeWidth={fine ? 1.7 : 2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {fine && <Path d="M50 176L60 170L66 178L78 172M118 176L128 170L136 178L148 172" stroke="#FF8A3D" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.8} />}
        </>
      );
      case 'moonlit': return (
        <>
          <Path d="M60 44C50 64 52 92 68 108C58 90 58 64 70 46Z" fill={rim} opacity={0.3} />
          {[[134, 56, 1.8], [142, 80, 1.3], [84, 146, 1.6], [118, 162, 2], [70, 168, 1.3], [128, 138, 1.3], [104, 176, 1.4]].map(([x, y, r]) => <Circle key={y} cx={x} cy={y} r={fine ? r : r! * 1.6} fill="#FFFFFF" opacity={0.85} />)}
          {fine && <Path d="M50 172C70 164 84 180 102 172C120 164 134 180 152 172" stroke={line} strokeWidth={1.4} fill="none" opacity={0.6} />}
        </>
      );
    }
  };
  return (
    <>
      <Defs><ClipPath id={id}><Path d={inside} /></ClipPath></Defs>
      <G clipPath={`url(#${id})`}>{art()}{children}</G>
    </>
  );
}

/** Wax runs down over the edge of the foot, and goes where the boss goes. */
export function Drips({ skin }: { skin: BossSkin }) {
  return skin === 'wax' ? <Path d="M44 192C44 186 50 186 50 192V198H44ZM88 194C88 188 96 188 96 194V200H88ZM146 192C146 186 154 186 154 192V199H146Z" fill="#6B161D" /> : null;
}

/** What each material leaves around itself. This stays put when the boss goes over. */
export function Shed({ skin }: { skin: BossSkin }) {
  const { fine } = useCanvas();
  switch (skin) {
    case 'ink': return <Ellipse cx={100} cy={196} rx={84} ry={5} fill="#0A0A16" stroke="#5A60A0" strokeWidth={1} />;
    case 'ember': return fine ? <G fill="#FFB25C">{[[34, 70, 1.8], [168, 96, 1.6], [28, 128, 1.3], [174, 44, 1.4], [160, 146, 1.7]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} />)}</G> : null;
    case 'stone': return fine ? <Path d="M24 197L30 188L37 197ZM167 197L172 190L179 197Z" fill="#4A4852" /> : null;
    default: return null;
  }
}
