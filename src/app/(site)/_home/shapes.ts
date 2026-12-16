/** Wavy spiral for the rose's text path, centred in a 400-wide box. */
export function roseSpiral(): string {
  const points: string[] = [];
  for (let step = 0; step <= 344; step++) {
    const t = (step / 40) * 2 * Math.PI;
    const r = (5 + 2.9 * t) * (1 + 0.07 * Math.sin(5 * t + 1));
    points.push(
      `${(200 + r * Math.cos(t)).toFixed(1)} ${(190 + r * Math.sin(t) * 0.92).toFixed(1)}`,
    );
  }
  return `M${points.join('L')}`;
}

const TIERS = [
  { rows: 8, from: 40, to: 190 },
  { rows: 9, from: 85, to: 285 },
  { rows: 10, from: 125, to: 385 },
];
const CHAR_WIDTH = 6.3;

/** Packs phrases into three widening tiers. Each row takes phrases until it is about full. */
export function treeRows(phrases: string[]): { text: string; width: number }[] {
  let next = 0;
  return TIERS.flatMap(({ rows, from, to }) =>
    Array.from({ length: rows }, (_, k) => {
      const width = Math.round(from + ((to - from) * k) / (rows - 1));
      let text = phrases[next++ % phrases.length];
      // Stop before a phrase that would be squeezed more than it helps.
      while ((text.length + phrases[next % phrases.length].length / 2) * CHAR_WIDTH < width)
        text += `  ${phrases[next++ % phrases.length]}`;
      return { text, width };
    }),
  );
}
