import { PHRASES } from './lib/phrases';
import { treeRows } from './lib/shapes';

const TREE_GREENS = ['#37d67a', '#2bbf6c', '#7ee8a2', '#24a35a'];
const LIGHTS = ['#ff5d5d', '#ffd23f'];
const ROW_HEIGHT = 15;

/** The tree of /xmas-tree as flat SVG text. Decorative, so hide it from screen readers where used. */
export function XmasTreeText() {
  const rows = treeRows(PHRASES.filter((text) => text !== 'Tôi yêu em'));
  const bottom = 26 + rows.length * ROW_HEIGHT;
  return (
    <svg viewBox={`0 0 400 ${bottom + 60}`} textAnchor="middle" fontSize={12} className="w-full">
      <text x={200} y={26} fill="#ffd23f" fontSize={19} fontWeight={700}>
        Tôi yêu em
      </text>
      {rows.map((row, i) => (
        <text
          key={i}
          x={200}
          y={26 + (i + 1) * ROW_HEIGHT}
          fill={i % 3 === 1 ? LIGHTS[i % 2] : TREE_GREENS[i % 4]}
          textLength={row.width}
          lengthAdjust="spacingAndGlyphs"
        >
          {row.text}
        </text>
      ))}
      {[1, 2, 3].map((n) => (
        <text key={n} x={200} y={bottom + n * ROW_HEIGHT} fill="#b5763a">
          Te amo
        </text>
      ))}
    </svg>
  );
}
