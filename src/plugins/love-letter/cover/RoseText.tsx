import { PHRASES } from './lib/phrases';
import { roseSpiral } from './lib/shapes';

const LEAF = '#37d67a';

/** The rose of /rose as flat SVG text. Decorative, so hide it from screen readers where used. */
export function RoseText() {
  return (
    <svg viewBox="0 0 400 480" className="w-full" fontSize={14}>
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
