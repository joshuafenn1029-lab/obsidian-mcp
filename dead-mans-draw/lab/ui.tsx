import { setWord, toPath } from '../src/ui/art/lettering';
const el = document.getElementById('lab')!;
const row = (word: string, y: number) => { const { letters, w } = setWord(word); return `<g transform="translate(10 ${y})">${letters.map((l) => `<path d="${toPath(l.solid)}" fill="#f4ead2"/><path d="${toPath(l.holes)}" fill="#2a1d18"/>`).join('')}</g><!-- ${w} -->`; };
el.innerHTML = `<svg viewBox="0 0 700 260" width="1400" height="520">${row('DEAD MAN’S', 10)}${row('DRAW!', 140)}</svg>`;
(window as any).__ready = true;
