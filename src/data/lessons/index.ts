/** CONTRACT (T5). Finds and loads lesson files. */
import type { Lesson } from '../../types/lesson';
import { LESSON_FILES } from './registry';

const readSample = (): unknown => require('../fixtures/sample-lesson.json');

/** Lesson 0 is the sample, for development. Null if a lesson has not been written yet. */
export function loadLesson(number: number): Lesson | null {
  const read = number === 0 ? readSample : LESSON_FILES[number];
  return read ? (read() as Lesson) : null;
}

/** Looks at the list of files and opens none of them. */
export function hasLesson(number: number): boolean {
  return number === 0 || number in LESSON_FILES;
}
