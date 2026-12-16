import type { ReactNode } from 'react';
import { LANGUAGE_DATA } from '@/plugins/love-letter/shared';
import { roseSpiral, treeRows } from './shapes';

// Lexend covers Latin only; other scripts would fall back to mismatched system fonts at this size.
const PHRASES = [...new Set(LANGUAGE_DATA.map((entry) => entry.text))].filter((text) =>
  /^[\p{Script=Latin}\p{Script=Cyrillic}\p{P}\p{M}\s]+$/u.test(text),
);

const LEAF = '#37d67a';
const TREE_GREENS = ['#37d67a', '#2bbf6c', '#7ee8a2', '#24a35a'];
const LIGHTS = ['#ff5d5d', '#ffd23f'];
const ROW_HEIGHT = 15;

function Learning() {
  return (
    <div
      className="grid aspect-17/12.5 w-full place-items-center border-t-3 border-label-ink bg-white bg-size-[20px_20px] font-hand text-[46px] font-semibold text-pen-ink"
      style={{
        backgroundImage:
          'linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)',
      }}
    >
      8 + 5 = ?
    </div>
  );
}

function Places() {
  return (
    <p className="w-full pr-5 pb-6 pl-9 text-[42px] leading-[1.1] font-extrabold tracking-[-0.04em]">
      Lẩu Nướng Cơm Cà phê Bún/Phở/Mỳ
    </p>
  );
}

function Trips() {
  // eslint-disable-next-line @next/next/no-img-element -- static decorative SVG, nothing to optimise
  return <img src="/vietnam.svg" alt="" width={1020} height={1075} className="mb-2 w-[84%]" />;
}

function Rose() {
  return (
    <svg viewBox="0 0 400 480" className="w-[74%]" fontSize={14}>
      <path id="rose-bloom" d={roseSpiral()} fill="none" />
      <path id="rose-stem" d="M205 345C190 390 215 430 200 478" fill="none" />
      <path id="rose-leaf" d="M214 440C242 405 285 385 345 392" fill="none" />
      <text fill="#ff6f9c" fontWeight={600}>
        <textPath href="#rose-bloom">{PHRASES.join('   ')}</textPath>
      </text>
      <text fill={LEAF}>
        <textPath href="#rose-stem">Te amo Ti amo Te dua</textPath>
      </text>
      <text fill={LEAF}>
        <textPath href="#rose-leaf">Je t&apos;aime Volim te</textPath>
      </text>
    </svg>
  );
}

function XmasTree() {
  const rows = treeRows(PHRASES.filter((text) => text !== 'Tôi yêu em'));
  const bottom = 26 + rows.length * ROW_HEIGHT;
  return (
    <svg viewBox={`0 0 400 ${bottom + 60}`} textAnchor="middle" fontSize={12} className="w-[74%]">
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

/** Cover art by ShowcaseItem.key. A project without one gets a plain cover. */
export const COVERS: Record<string, ReactNode> = {
  learning: <Learning />,
  places: <Places />,
  trips: <Trips />,
  rose: <Rose />,
  'xmas-tree': <XmasTree />,
};
