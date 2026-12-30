/**
 * Makes a saved game small enough to copy and paste. A model guesses every bit from the few bytes before it, and an arithmetic coder writes
 * down only the surprises; saves repeat themselves a great deal, so there are few. Both directions run the same model, and it uses nothing
 * but + - * / so that Safari and Chrome come to exactly the same guesses.
 */
const ORDERS = [1, 2, 3, 4, 6] as const;
const N = ORDERS.length + 1;
const BITS = 18;

/** e^x by its series: Math.exp may differ in the last digit from one browser to the next. */
function exp(x: number): number {
  if (x < 0) return 1 / exp(-x);
  let term = 1;
  let sum = 1;
  for (let i = 1; i < 60; i++) { term = (term * x) / i; sum += term; }
  return sum;
}
const SPAN = 12;
const FINE = 4096;
const SQUASH = Float64Array.from({ length: FINE + 1 }, (_, i) => 1 / (1 + exp(-((i / FINE) * 2 - 1) * SPAN)));
const squash = (x: number): number => SQUASH[Math.min(FINE, Math.max(0, Math.round(((x / SPAN + 1) / 2) * FINE)))]!;
const STRETCH = ((): Float64Array => {
  const out = new Float64Array(FINE);
  let at = 0;
  for (let i = 0; i < FINE; i++) { const p = (i + 0.5) / FINE; while (at < FINE && SQUASH[at]! < p) at += 1; out[i] = ((at / FINE) * 2 - 1) * SPAN; }
  return out;
})();

class Oracle {
  private readonly odds = Array.from({ length: N }, () => new Float32Array(1 << BITS).fill(0.5));
  private readonly seen = Array.from({ length: N }, () => new Uint8Array(1 << BITS));
  private readonly weights = new Float64Array(N * 256).fill(0.3);
  private readonly hashes = new Int32Array(N);
  private readonly slots = new Int32Array(N);
  private readonly says = new Float64Array(N);
  private readonly past: number[] = [0, 0, 0, 0, 0, 0];
  private word = 0;
  private bits = 1;
  private p = 0.5;

  /** Chance that the next bit is a one, as a whole number of 65536ths. */
  guess(): number {
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const h = Math.imul(this.hashes[i]! ^ Math.imul(this.bits, 0x9e3779b1), 0x85ebca6b);
      const slot = (h ^ (h >>> 15)) >>> (32 - BITS);
      this.slots[i] = slot;
      const s = STRETCH[Math.min(FINE - 1, Math.floor(this.odds[i]![slot]! * FINE))]!;
      this.says[i] = s;
      sum += s * this.weights[i * 256 + this.bits]!;
    }
    this.p = squash(sum);
    return Math.min(65000, Math.max(536, Math.round(this.p * 65536)));
  }
  learn(bit: number): void {
    const miss = (bit - this.p) * 0.02;
    for (let i = 0; i < N; i++) {
      const slot = this.slots[i]!;
      const w = i * 256 + this.bits;
      this.weights[w] = this.weights[w]! + miss * this.says[i]!;
      const n = this.seen[i]![slot]!;
      this.odds[i]![slot]! += (bit - this.odds[i]![slot]!) / (n + 1.6);
      if (n < 24) this.seen[i]![slot] = n + 1;
    }
    this.bits = this.bits * 2 + bit;
    if (this.bits < 256) return;
    const byte = this.bits - 256;
    this.bits = 1;
    this.past.unshift(byte);
    this.past.pop();
    // The last word and the punctuation around it: in a save that is the name of the field.
    this.word = (byte >= 97 && byte <= 122) || (byte >= 65 && byte <= 90) ? Math.imul(this.word + byte, 0x2f0b4c47) : byte === 58 || byte === 34 ? this.word : 0;
    let h = 0;
    let k = 0;
    ORDERS.forEach((order, i) => { while (k < order) h = Math.imul(h ^ (this.past[k++]! + 1), 0x5bd1e995) + k; this.hashes[i] = h; });
    this.hashes[N - 1] = Math.imul(this.word, 0x1b873593) ^ byte;
  }
}

/** The first four bytes say how long it was. */
export function squeeze(data: Uint8Array): Uint8Array {
  const out: number[] = [24, 16, 8, 0].map((s) => (data.length >>> s) & 255);
  const model = new Oracle();
  let lo = 0;
  let hi = 0xffffffff;
  for (const byte of data) for (let i = 7; i >= 0; i--) {
    const bit = (byte >> i) & 1;
    const mid = lo + Math.floor(((hi - lo) * model.guess()) / 65536);
    if (bit) hi = mid; else lo = mid + 1;
    model.learn(bit);
    while (Math.floor(lo / 0x1000000) === Math.floor(hi / 0x1000000)) { out.push(Math.floor(hi / 0x1000000)); lo = (lo % 0x1000000) * 256; hi = (hi % 0x1000000) * 256 + 255; }
  }
  for (const s of [0x1000000, 0x10000, 0x100, 1]) out.push(Math.floor(hi / s) % 256);
  return Uint8Array.from(out);
}
export function unfold(data: Uint8Array, most = 8e6): Uint8Array {
  let at = 0;
  const next = (): number => data[at++] ?? 0;
  const word = (): number => next() * 0x1000000 + next() * 0x10000 + next() * 0x100 + next();
  const size = word();
  if (size > most) throw new Error('too large');
  const out = new Uint8Array(size);
  const model = new Oracle();
  let lo = 0;
  let hi = 0xffffffff;
  let code = word();
  for (let n = 0; n < size; n++) {
    let byte = 0;
    for (let i = 0; i < 8; i++) {
      const mid = lo + Math.floor(((hi - lo) * model.guess()) / 65536);
      const bit = code <= mid ? 1 : 0;
      if (bit) hi = mid; else lo = mid + 1;
      model.learn(bit);
      byte = byte * 2 + bit;
      while (Math.floor(lo / 0x1000000) === Math.floor(hi / 0x1000000)) { code = (code % 0x1000000) * 256 + next(); lo = (lo % 0x1000000) * 256; hi = (hi % 0x1000000) * 256 + 255; }
    }
    out[n] = byte;
  }
  return out;
}
