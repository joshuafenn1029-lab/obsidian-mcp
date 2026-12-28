/** Picks lines like cards from a shuffled deck: nothing comes round again until the rest have been said. */

interface Deck {
  said: Set<string>;
  last: string | null;
}
const decks = new Map<string, Deck>();

/** `key` names the deck; `lines` are the cards that fit right now, which may change from call to call. */
export function draw(key: string, lines: readonly string[]): string {
  const deck = decks.get(key) ?? { said: new Set<string>(), last: null };
  decks.set(key, deck);
  let fresh = lines.filter((line) => !deck.said.has(line));
  if (!fresh.length) {
    for (const line of lines) deck.said.delete(line);
    fresh = lines.length > 1 ? lines.filter((line) => line !== deck.last) : [...lines];
  }
  const line = fresh[Math.floor(Math.random() * fresh.length)] ?? '';
  deck.said.add(line);
  deck.last = line;
  return line;
}

/** Fills `{slots}`. Null when the line needs something we do not have. */
export function fill(line: string, slots: Partial<Record<string, string>>): string | null {
  let whole = true;
  const text = line.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = slots[name];
    if (value === undefined) whole = false;
    return value ?? '';
  });
  return whole ? text : null;
}
