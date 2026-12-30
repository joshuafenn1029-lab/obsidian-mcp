/** Small things said the same way everywhere. */
import { SIGNALS, ENVIRONMENTS } from '../content/world';
import type { TimeOfDay, EnvironmentId } from '../types/common';
import type { Zone } from '../types/duel';
import type { EnemyProfile } from '../types/enemies';

const ONES = ['nobody', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export const inWords = (n: number): string => (n < 20 ? (ONES[n] ?? String(n)) : n < 100 ? `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ''}` : String(n));
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** What people call him. */
export const known = (e: Pick<EnemyProfile, 'first' | 'last' | 'nickname'>): string => e.nickname || e.last || e.first;
export const born = (e: Pick<EnemyProfile, 'first' | 'last'>): string => [e.first, e.last].filter(Boolean).join(' ');
export const WHEN: Record<TimeOfDay, string> = { day: 'by daylight', dusk: 'at dusk', night: 'by night' };
export const where = (env: EnvironmentId, time: TimeOfDay): string => `${ENVIRONMENTS[env].name}, ${WHEN[time]}`;
export const seconds = (t: number | null): string => (t === null ? 'Never' : `${t.toFixed(2)} s`);
export const ZONE: Record<Zone, string> = { head: 'Head', chest: 'Chest', stomach: 'Stomach', gunArm: 'Gun arm', offArm: 'Off arm', leg: 'Leg', hat: 'Hat', gun: 'His gun', miss: 'Miss' };
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
export { SIGNALS };
/** He or she. Bosses and legends are people too. */
export const pro = (who: { appearance: { body: 'male' | 'female' } }): { he: string; him: string; his: string } => (who.appearance.body === 'female' ? { he: 'she', him: 'her', his: 'her' } : { he: 'he', him: 'him', his: 'his' });
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${inWords(n)} times`);
