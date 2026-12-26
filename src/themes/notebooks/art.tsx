import type { ReactNode } from 'react';
import { RoseText, XmasTreeText } from '@/plugins/love-letter/cover';
import { ForestCover } from '@/plugins/last-light/cover';
import { StoryCover } from '@/plugins/trips/cover';

function Learning() {
  return (
    <div
      className="grid aspect-17/12.5 w-full place-items-center border-t-3 border-(--label-ink) bg-white bg-size-[20px_20px] font-(family-name:--font-playpen) text-[46px] font-semibold text-(--pen-ink)"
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

/** Cover art by ShowcaseItem.key. A project without one gets a plain cover. */
export const ART: Record<string, ReactNode> = {
  learning: <Learning />,
  places: <Places />,
  trips: <Trips />,
  story: <StoryCover />,
  rose: (
    <div className="w-[74%]">
      <RoseText />
    </div>
  ),
  'xmas-tree': (
    <div className="w-[74%]">
      <XmasTreeText />
    </div>
  ),
  forest: (
    <div className="w-[74%]">
      <ForestCover />
    </div>
  ),
};
