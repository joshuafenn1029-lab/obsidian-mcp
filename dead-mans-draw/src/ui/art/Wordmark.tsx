/** The name of the game: bone type over a red word, arched like a cover, every counter a coffin. */
import type { Vec } from '../../core/math';
import { bend, setWord, toPath, type Outline } from './lettering';

const W = 600;
const line = (word: string, track: number, top: (u: number) => number, bottom: (u: number) => number): Outline[] => {
  const { letters, w } = setWord(word, track);
  return bend(letters, (p: Vec) => { const x = (p.x / w) * W; const u = (x / W) * 2 - 1; const t = p.y / 100; return { x, y: top(u) * (1 - t) + bottom(u) * t }; });
};
let made: { d: string; holes: string; red: boolean }[] | null = null;
const letters = () => (made ??= [
  ...line('DEAD MAN’S', 9, (u) => 4 + 46 * u * u, (u) => 104 + 25 * u * u).map((l) => ({ d: toPath(l.solid), holes: toPath(l.holes), red: false })),
  ...line('DRAW', 8, (u) => 117 + 25 * u * u, (u) => 322 - 13 * u * u).map((l) => ({ d: toPath(l.solid), holes: toPath(l.holes), red: true })),
]);
const FIELD = 'M-40-40H680V380H-40Z';
export function Wordmark({ class: cls = '' }: { class?: string }) {
  return (
    <svg class={`wordmark ${cls}`} viewBox="-20 -8 640 352" role="img" aria-label="Dead Man’s Draw">
      {letters().map((l, i) => {
        const id = `dmd-w${i}`;
        const [fill, shade, rim] = l.red ? ['#b3150f', '#6a0c0b', '#e8604a'] : ['#f1e3c0', '#c2a06c', '#fffaea'];
        return (
          <g key={id}>
            <defs><path id={id} d={l.d} /><clipPath id={`${id}c`}><use href={`#${id}`} /></clipPath></defs>
            <g fill="#1a1216" stroke="#1a1216" stroke-width="8" stroke-linejoin="round">{[8, 5, 2].map((k) => <use key={k} href={`#${id}`} x={-k} y={k * 1.35} />)}<use href={`#${id}`} /></g>
            <use href={`#${id}`} fill={fill} />
            <g clip-path={`url(#${id}c)`} fill-rule="evenodd">
              <g transform={l.red ? 'translate(6 -8)' : 'translate(3.6 -4.8)'}><path d={`${FIELD}${l.d}`} fill={shade} /></g>
              <g transform={l.red ? 'translate(-2.2 3)' : 'translate(-1.4 1.9)'}><path d={`${FIELD}${l.d}`} fill={rim} /></g>
            </g>
            <path d={l.holes} fill="#1a1216" />
          </g>
        );
      })}
    </svg>
  );
}
