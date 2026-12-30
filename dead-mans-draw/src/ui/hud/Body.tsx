/** A doctor's sketch: what has been hit is filled in. `flip` for the man on the right, so his gun arm is where you see it. */
import type { Wounds } from '../../types/duel';

const PARTS: [keyof Wounds, string, [number, number], string][] = [
  ['legF', 'M22.6 41H29.4L30.4 53 31.6 62H24.6L23.6 53Z', [27, 51], 'left leg'], ['legN', 'M14.6 41H21.4L20.4 53 19.4 62H12.4L13.6 53Z', [17.4, 51], 'right leg'],
  ['armF', 'M30.4 19Q34 20 35.4 26L37.6 37Q37.4 40.6 35.4 40.6 33.4 40.6 33 37.6L29.6 26Z', [33.6, 30], 'left arm'], ['armN', 'M13.6 19Q10 20 8.6 26L6.4 37Q6.6 40.6 8.6 40.6 10.6 40.6 11 37.6L14.4 26Z', [10.4, 30], 'right arm'],
  ['stomach', 'M15.4 31.6H28.6L29.4 40.4H14.6Z', [22, 36], 'stomach'], ['chest', 'M14.5 18.6Q22 15.4 29.5 18.6L28.6 31H15.4Z', [22, 24.4], 'chest'],
];
const HAT = 'M11.6 8Q22 10.6 32.4 8L27.6 6.6 27 1.8 22 3 17 1.8 16.4 6.6Z';
export function Body({ wounds, hand, hat = true, flip }: { wounds: Wounds; hand?: 'N' | 'F'; hat?: boolean; flip?: boolean }) {
  const hurt = PARTS.filter(([part]) => wounds[part] > 0).map((p) => p[3]);
  if (wounds.head) hurt.push('head');
  return (
    <svg class="body" viewBox="0 0 44 65" style={flip ? 'transform:scaleX(-1)' : undefined} role="img" aria-label={hurt.length ? `Hit in the ${hurt.join(', ')}` : 'Unhurt'}>
      <g stroke-linejoin="round" stroke-width="3.4" stroke="var(--ink)" fill="var(--ink)">{PARTS.map(([part, d]) => <path key={part} d={d} />)}<ellipse cx="22" cy="11" rx="4.8" ry="5.8" />{hat && <path d={HAT} />}</g>
      {PARTS.map(([part, d]) => <path key={part} d={d} fill={wounds[part] ? 'var(--blood-bright)' : 'var(--bone)'} />)}
      <ellipse cx="22" cy="11" rx="4.8" ry="5.8" fill={wounds.head ? 'var(--blood-bright)' : 'var(--bone)'} />
      {hat && <path d={HAT} fill="var(--dust)" stroke="var(--ink)" stroke-width=".8" />}
      {hand && <path d="M-1.6-1H1.8L2.4 9H.2L-.4 3H-2.6Z" transform={hand === 'N' ? 'translate(7.6 41) rotate(14)' : 'translate(36.4 41) rotate(-14) scale(-1 1)'} fill="var(--brass)" stroke="var(--ink)" stroke-width="1.2" paint-order="stroke" />}
      {PARTS.map(([part, , [x, y]]) => wounds[part] > 0 && <circle key={part} cx={x} cy={y} r="1.7" fill="var(--ink)" />)}
      {wounds.head > 0 && <circle cx="23" cy="10" r="1.6" fill="var(--ink)" />}
    </svg>
  );
}
