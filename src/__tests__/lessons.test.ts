/** The lesson loader and the list it reads from. */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LAST_LESSON } from '../data/curriculum';
import { hasLesson, loadLesson } from '../data/lessons';

type Loader = typeof import('../data/lessons');
type Registry = typeof import('../data/lessons/registry');

const FOLDER = path.join(__dirname, '../data/lessons');
const SCRIPT = path.join(__dirname, '../../scripts/build-lesson-registry.mjs');
const NUMBERS = Array.from({ length: LAST_LESSON }, (_, i) => i + 1);

const fileName = (number: number) => `lesson-${String(number).padStart(3, '0')}.json`;
const written = NUMBERS.filter((n) => fs.existsSync(path.join(FOLDER, fileName(n))));

/** Lesson files read so far by the modules now in memory. */
const opened = () => Object.keys(require.cache).filter((file) => /(lesson-\d+|sample-lesson)\.json$/.test(file)).map((file) => path.basename(file));

const build = (...args: string[]) => {
  const { status, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
  return { status, stderr };
};

describe('loading lessons', () => {
  test('starting up and asking what exists reads nothing', () => {
    jest.isolateModules(() => {
      const loader = require('../data/lessons') as Loader;
      [0, ...NUMBERS].forEach(loader.hasLesson);
      expect(opened()).toEqual([]);
      loader.loadLesson(0);
      expect(opened()).toEqual(['sample-lesson.json']);
    });
  });

  test('one lesson is read at a time, and only when it is wanted', () => {
    const third = jest.fn(() => ({ number: 3 }));
    const ninth = jest.fn(() => ({ number: 9 }));
    jest.isolateModules(() => {
      jest.doMock('../data/lessons/registry', () => ({ LESSON_FILES: { 3: third, 9: ninth } }));
      const loader = require('../data/lessons') as Loader;
      expect([1, 3, 4, 9, 10].map(loader.hasLesson)).toEqual([false, true, false, true, false]);
      expect(third).not.toHaveBeenCalled();
      expect(loader.loadLesson(3)).toEqual({ number: 3 });
      expect(loader.loadLesson(4)).toBeNull();
      expect(ninth).not.toHaveBeenCalled();
    });
    jest.dontMock('../data/lessons/registry');
  });

  test('lesson 0 is the sample', () => {
    expect(hasLesson(0)).toBe(true);
    expect(loadLesson(0)).toEqual(JSON.parse(fs.readFileSync(path.join(FOLDER, '../fixtures/sample-lesson.json'), 'utf8')));
  });

  test('every file on disk can be loaded, and every gap is null', () => {
    expect(NUMBERS.filter(hasLesson)).toEqual(written);
    expect(NUMBERS.filter((n) => loadLesson(n) !== null)).toEqual(written);
  });

  test.each([-1, LAST_LESSON + 1, 1.5, NaN, Infinity])('there is no lesson %p', (number) => {
    expect(hasLesson(number)).toBe(false);
    expect(loadLesson(number)).toBeNull();
  });
});

describe('the list of lesson files', () => {
  test('is in step with the folder', () => {
    expect(build('--check')).toEqual({ status: 0, stderr: '' });
  });

  describe('is built from whatever is there', () => {
    let folder: string;
    const add = (...names: string[]) => names.forEach((name) => fs.writeFileSync(path.join(folder, name), JSON.stringify({ from: name })));
    const list = () => {
      let files: Registry['LESSON_FILES'] = {};
      jest.isolateModules(() => {
        files = (require(path.join(folder, 'registry.ts')) as Registry).LESSON_FILES;
      });
      return files;
    };

    beforeEach(() => {
      folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lessons-'));
    });
    afterEach(() => fs.rmSync(folder, { recursive: true }));

    test('nothing yet', () => {
      expect(build('--dir', folder).status).toBe(0);
      expect(list()).toEqual({});
    });

    test('a few, with gaps', () => {
      add(fileName(100), fileName(7), fileName(1), fileName(12));
      build('--dir', folder);
      const files = list();
      expect(Object.keys(files)).toEqual(['1', '7', '12', '100']);
      expect(files[7]?.()).toEqual({ from: 'lesson-007.json' });
      expect(files[8]).toBeUndefined();
    });

    test('names it does not know are left out and pointed at', () => {
      add('lesson-000.json', 'lesson-101.json', 'lesson-7.json', 'notes.json', fileName(2));
      expect(build('--dir', folder).stderr).toMatch(/lesson-000[^]*lesson-101[^]*lesson-7\.json[^]*notes/);
      expect(Object.keys(list())).toEqual(['2']);
    });

    test('--check notices a lesson added or taken away, and changes nothing itself', () => {
      const target = path.join(folder, 'registry.ts');
      expect(build('--dir', folder, '--check').status).toBe(1);
      expect(fs.existsSync(target)).toBe(false);

      add(fileName(1), fileName(2));
      build('--dir', folder);
      expect(build('--dir', folder, '--check').status).toBe(0);

      add(fileName(3));
      const before = fs.readFileSync(target, 'utf8');
      expect(build('--dir', folder, '--check')).toEqual({ status: 1, stderr: expect.stringContaining('out of date') });
      expect(fs.readFileSync(target, 'utf8')).toBe(before);

      fs.rmSync(path.join(folder, fileName(3)));
      expect(build('--dir', folder, '--check').status).toBe(0);
      fs.rmSync(path.join(folder, fileName(1)));
      expect(build('--dir', folder, '--check').status).toBe(1);
    });
  });
});
