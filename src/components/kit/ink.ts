/** Colour arithmetic for illustrations. Interface colours come straight from the tokens. */

type Rgb = [number, number, number];

const read = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

const pair = (channel: number): string => Math.round(channel).toString(16).padStart(2, '0');

/** `amount` 0 gives `from`, 1 gives `to`. */
export function mix(from: string, to: string, amount: number): string {
  const a = read(from);
  const b = read(to);
  const t = Math.max(0, Math.min(1, amount));
  return `#${pair(a[0] + (b[0] - a[0]) * t)}${pair(a[1] + (b[1] - a[1]) * t)}${pair(a[2] + (b[2] - a[2]) * t)}`;
}

/** The same colour, see-through. */
export function veil(hex: string, opacity: number): string {
  const [r, g, b] = read(hex);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
