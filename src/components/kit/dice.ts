/** Repeatable randomness: the same seed always builds the same rubble, sparks and mist. */
export function dice(seed: number): (low?: number, high?: number) => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return (low = 0, high = 1) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return low + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (high - low);
  };
}
