/** CONTRACT (T5). Finds and loads lesson files. */
import type { Lesson } from '../../types/lesson';
import sample from '../fixtures/sample-lesson.json';

/** Lesson 0 is the sample, for development. Null if a lesson has not been written yet. */
export function loadLesson(number: number): Lesson | null {
  return number === 0 ? (sample as unknown as Lesson) : null;
}

export function hasLesson(number: number): boolean {
  return number === 0;
}
