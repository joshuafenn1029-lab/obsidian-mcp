/**
 * The people. `?view=people` strangers (seed, level, archetype, n), `?view=roster&world=7&territory=dustwater` the eight of a town,
 * `?view=named` all bosses and legends. `&text=0` pictures only, `&crop=bust` faces.
 */
import { portrait } from '../src/character/pictures';
import { bossProfile, drifter, legendProfile, LEGENDS, territoryRoster } from '../src/enemies';
import { BOSS_IDS, TERRITORY_IDS, type ArchetypeId, type TerritoryId } from '../src/types/common';
import { fullName, type EnemyProfile } from '../src/types/enemies';

const q = new URLSearchParams(location.search);
const num = (key: string, or: number): number => Number(q.get(key) ?? or);
const view = q.get('view') ?? 'people';
const people: EnemyProfile[] = view === 'named' ? [...BOSS_IDS.map((id) => bossProfile(id)), ...LEGENDS.map((l) => legendProfile(l.key, 25, 'cinder-gorge'))]
  : view === 'roster' ? territoryRoster(num('world', 7), (q.get('territory') as TerritoryId) ?? 'dustwater')
  : Array.from({ length: num('n', 24) }, (_, i) => drifter({ seed: num('seed', 1) * 1000 + i, territory: (q.get('territory') as TerritoryId) ?? TERRITORY_IDS[i % 9]!, level: num('level', 5 + ((i * 7) % 45)), ...(q.has('archetype') ? { archetype: q.get('archetype') as ArchetypeId } : {}) }));

const wall = document.getElementById('wall') as HTMLElement;
const add = (to: HTMLElement, tag: string, text: string): void => { const el = document.createElement(tag); el.textContent = text; to.append(el); };
for (const e of people.slice(num('from', 0), num('from', 0) + num('show', 99))) {
  const card = document.createElement('article');
  wall.append(card);
  const bust = q.get('crop') === 'bust';
  const picture = await portrait(e.appearance, bust ? { w: 170, h: 190, crop: 'bust' } : { w: 150, h: 270, crop: 'full' });
  picture.style.height = bust ? '190px' : '270px';
  card.append(picture);
  add(card, 'h2', fullName(e));
  add(card, 'small', `${e.archetype}, level ${e.level}, ${e.rarity}, ${'★'.repeat(e.stars)}, $${e.bounty}, ${e.weaponId}${e.skinId ? ` (${e.skinId})` : ''}`);
  if (q.get('text') === '0') continue;
  add(card, 'p', `Wanted for: ${e.crime}`);
  add(card, 'p', e.bio);
  for (const line of Object.values(e.lines)) add(card, 'q', line);
}
(window as unknown as { __ready: boolean }).__ready = true;
