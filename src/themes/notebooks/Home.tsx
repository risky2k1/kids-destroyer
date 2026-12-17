import type { CSSProperties } from 'react';
import Link from 'next/link';
import { cn } from '@/core/kit/lib/utils';
import type { ShowcaseItem, ShowcaseTone } from '@/core/modules';
import type { HomeProps } from '@/core/themes';
import { ART } from './art';

const COVERS: Record<ShowcaseTone, string> = {
  blue: 'bg-chart-2',
  yellow: 'bg-chart-3',
  green: 'bg-chart-4',
  night: 'bg-[#05030a]',
  pine: 'bg-[#0b2a1c]',
};
const LABELS: Record<ShowcaseItem['kind'], string> = { app: 'Vở', gift: 'Tặng', game: 'Chơi' };
const TILTS = ['-3deg', '2deg', '-1.2deg', '2.6deg', '-2deg'];

// Page edges under the cover, then the shadow on the desk.
const PAGES =
  'shadow-[0_2px_0_#fff,0_4px_0_#bbb,0_6px_0_#fff,0_8px_0_#999,10px_18px_22px_var(--desk-shadow)]';

function Book({ book, tilt }: { book: ShowcaseItem; tilt: string }) {
  const art = ART[book.key];
  return (
    <li>
      <Link
        href={book.href}
        style={{ '--tilt': tilt } as CSSProperties}
        className={cn(
          'relative flex aspect-17/24 w-[min(330px,86vw)] rotate-(--tilt) flex-col items-center justify-end overflow-hidden rounded-l-[3px] rounded-r-[9px] outline-offset-4 outline-foreground transition-[rotate,translate] duration-200 hover:-translate-y-2.5 hover:rotate-0 focus-visible:-translate-y-2.5 focus-visible:rotate-0 focus-visible:outline-4 motion-reduce:transition-none',
          PAGES,
          COVERS[book.tone],
        )}
      >
        <span className="absolute inset-y-0 left-0 z-10 w-4 bg-black/20" aria-hidden />
        <div className="absolute top-8 right-7 left-11 z-10 border-2 border-(--label-ink) bg-(--label-paper) p-1 text-(--label-ink)">
          <div className="border border-(--label-ink) px-2.5 pt-1.5 pb-2.5 text-[15px]">
            <h2 className="flex items-baseline gap-2 border-b-2 border-dotted border-(--label-ink) pt-1">
              <span className="text-[13px] font-base">{LABELS[book.kind]}</span>
              <span className="font-(family-name:--font-playpen) text-[21px] leading-tight font-semibold text-(--pen-ink)">
                {book.title}
              </span>
            </h2>
            {[book.description, ...(book.needsLogin ? ['Cần đăng nhập'] : [])].map((line) => (
              <p key={line} className="border-b-2 border-dotted border-(--label-ink) pt-1">
                {line}
              </p>
            ))}
          </div>
        </div>
        {art && (
          <div className="flex w-full flex-col items-center" aria-hidden>
            {art}
          </div>
        )}
      </Link>
    </li>
  );
}

/** Presentation only: data and links come from the app. */
export function Home({ intro, items }: HomeProps) {
  return (
    <main className="px-4 pb-16 sm:px-8 lg:px-14">
      <h1 className="py-2 text-xl leading-snug font-semibold sm:text-2xl lg:text-[28px]">
        {intro}
      </h1>
      {items.length === 0 ? (
        <p className="py-10 text-lg">Chưa có gì để xem ở đây.</p>
      ) : (
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-9 pt-6">
          {items.map((item, i) => (
            <Book key={item.key} book={item} tilt={TILTS[i % TILTS.length]} />
          ))}
        </ul>
      )}
    </main>
  );
}
