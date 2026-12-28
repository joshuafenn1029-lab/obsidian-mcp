/** The hundred squares of the climb, and everything that has to line up with them. */
import fs from 'node:fs';
import path from 'node:path';
import { CURRICULUM, LAST_LESSON, lessonMeta, tierOfLesson } from '../data/curriculum';
import { hasLesson, loadLesson } from '../data/lessons';
import { WORLDS, WORLD_ORDER, worldOfLesson } from '../theme/worlds';
import type { BossTier, Lesson, WorldId } from '../types/lesson';

const BRIEFS = path.join(__dirname, '../../docs/briefs');

const numbersWhere = (test: (n: number) => boolean) => CURRICULUM.map((square) => square.number).filter(test);
const repeated = (values: string[]) => values.filter((value, i) => values.indexOf(value) !== i);

describe('the curriculum', () => {
  test('is a hundred squares, in order', () => {
    expect(LAST_LESSON).toBe(100);
    expect(CURRICULUM.map((square) => square.number)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    expect(lessonMeta(1)).toBe(CURRICULUM[0]);
    expect(lessonMeta(100)).toBe(CURRICULUM[99]);
    expect(lessonMeta(0)).toBeUndefined();
    expect(lessonMeta(101)).toBeUndefined();
  });

  test('every fifth square holds an elite boss, and every twenty-fifth ends a world', () => {
    const squares = (tier: BossTier) => numbersWhere((n) => lessonMeta(n)?.tier === tier);
    expect(squares('world')).toEqual([25, 50, 75, 100]);
    expect(squares('elite')).toEqual([5, 10, 15, 20, 30, 35, 40, 45, 55, 60, 65, 70, 80, 85, 90, 95]);
    expect(squares('mini')).toHaveLength(80);
    expect(tierOfLesson(0)).toBe('mini');
  });

  test('worlds are twenty-five squares each, from the undercroft up', () => {
    const squares = (world: WorldId) => numbersWhere((n) => lessonMeta(n)?.world === world);
    const run = (from: number) => Array.from({ length: 25 }, (_, i) => from + i);
    expect(WORLD_ORDER).toEqual(['beginner-dungeon', 'tactical-arena', 'opening-wizard', 'grandmaster-citadel']);
    expect(WORLD_ORDER.map(squares)).toEqual([run(1), run(26), run(51), run(76)]);
    expect(WORLD_ORDER.map((id) => [WORLDS[id].id, WORLDS[id].order])).toEqual(WORLD_ORDER.map((id, i) => [id, i + 1]));
    expect(worldOfLesson(0)).toBe('beginner-dungeon');
  });

  test('no two squares share a title or a boss', () => {
    expect(repeated(CURRICULUM.map((square) => square.title))).toEqual([]);
    expect(repeated(CURRICULUM.map((square) => square.boss))).toEqual([]);
    expect(repeated(CURRICULUM.map((square) => square.bossTitle))).toEqual([]);
  });

  test('every square is filled in, with a title short enough for a lesson file', () => {
    const blank = CURRICULUM.filter((s) => ![s.title, s.skill, s.icon, s.boss, s.bossTitle].every((text) => text.trim() !== '' && text === text.trim()));
    expect(blank).toEqual([]);
    expect(CURRICULUM.filter((s) => s.title.length > 34).map((s) => s.title)).toEqual([]);
  });

  test('the four who matter stand at the end of their worlds', () => {
    expect([25, 50, 75, 100].map((n) => lessonMeta(n)?.boss)).toEqual(['Murrow', 'Oktavia', 'Magister Incipit', 'The King Who Adjourned']);
  });

  test('the briefs the lesson writers copy from say the same', () => {
    type Brief = { number: number; title: string; boss: { name: string; title: string } };
    const files = fs.existsSync(BRIEFS) ? fs.readdirSync(BRIEFS).filter((name) => name.endsWith('.json')) : [];
    const briefs = files.flatMap((name) => JSON.parse(fs.readFileSync(path.join(BRIEFS, name), 'utf8')) as Brief[]);
    const theirs = briefs.map((b) => [b.number, b.title, b.boss.name, b.boss.title]);
    expect(theirs).toEqual(briefs.map(({ number }) => { const s = lessonMeta(number); return [number, s?.title, s?.boss, s?.bossTitle]; }));
  });
});

describe('the lessons written so far', () => {
  /** Everything about a lesson file that disagrees with its square. */
  const mismatches = (number: number, lesson: Lesson | null): string[] => {
    const square = lessonMeta(number);
    if (!lesson || !square) return [`lesson ${number} could not be loaded`];
    const pairs: [string, unknown, unknown][] = [
      ['id', lesson.id, `lesson-${String(number).padStart(3, '0')}`],
      ['number', lesson.number, number],
      ['world', lesson.world, square.world],
      ['title', lesson.title, square.title],
      ['boss.name', lesson.boss.name, square.boss],
      ['boss.title', lesson.boss.title, square.bossTitle],
      ['boss.tier', lesson.boss.tier, square.tier],
    ];
    return pairs.filter(([, is, should]) => is !== should).map(([field, is, should]) => `lesson ${number}: ${field} is ${JSON.stringify(is)}, should be ${JSON.stringify(should)}`);
  };

  test('all match their square on the climb', () => {
    expect(numbersWhere(hasLesson).flatMap((n) => mismatches(n, loadLesson(n)))).toEqual([]);
  });

  test('a lesson in the wrong place would be noticed', () => {
    const fields = mismatches(5, loadLesson(0)).map((line) => line.split(' ')[2]);
    expect(fields).toEqual(['id', 'number', 'title', 'boss.name', 'boss.title', 'boss.tier']);
  });
});
