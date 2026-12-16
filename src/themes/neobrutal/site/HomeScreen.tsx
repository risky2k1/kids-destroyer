import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/themes/neobrutal/lib/utils';

export type HomeBook = {
  key: string;
  kind: string;
  title: string;
  lines: string[];
  href: string;
  coverClass: string;
  art?: ReactNode;
};

const TILTS = ['-3deg', '2deg', '-1.2deg', '2.6deg', '-2deg'];

const DESK: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(91deg, transparent 0 38px, var(--desk-grain) 38px 40px, transparent 40px 97px, var(--desk-grain) 97px 98px)',
};

// Page edges under the cover, then the shadow on the desk.
const PAGES =
  'shadow-[0_2px_0_#fff,0_4px_0_#bbb,0_6px_0_#fff,0_8px_0_#999,10px_18px_22px_var(--desk-shadow)]';

function Book({ book, tilt }: { book: HomeBook; tilt: string }) {
  return (
    <li>
      <Link
        href={book.href}
        style={{ '--tilt': tilt } as CSSProperties}
        className={cn(
          'relative flex aspect-17/24 w-[min(330px,86vw)] rotate-(--tilt) flex-col items-center justify-end overflow-hidden rounded-l-[3px] rounded-r-[9px] outline-offset-4 outline-foreground transition-[rotate,translate] duration-200 hover:-translate-y-2.5 hover:rotate-0 focus-visible:-translate-y-2.5 focus-visible:rotate-0 focus-visible:outline-4 motion-reduce:transition-none',
          PAGES,
          book.coverClass,
        )}
      >
        <span className="absolute inset-y-0 left-0 z-10 w-4 bg-black/20" aria-hidden />
        <div className="absolute top-8 right-7 left-11 z-10 border-2 border-label-ink bg-label-paper p-1 text-label-ink">
          <div className="border border-label-ink px-2.5 pt-1.5 pb-2.5 text-[15px]">
            <h2 className="flex items-baseline gap-2 border-b-2 border-dotted border-label-ink pt-1">
              <span className="text-[13px] font-base">{book.kind}</span>
              <span className="font-hand text-[21px] leading-tight font-semibold text-pen-ink">
                {book.title}
              </span>
            </h2>
            {book.lines.map((line) => (
              <p key={line} className="border-b-2 border-dotted border-label-ink pt-1">
                {line}
              </p>
            ))}
          </div>
        </div>
        {book.art && (
          <div className="flex w-full flex-col items-center" aria-hidden>
            {book.art}
          </div>
        )}
      </Link>
    </li>
  );
}

/** Public home page: every project is a notebook on the desk. Presentation only. */
export function HomeScreen({
  siteName,
  logo,
  intro,
  actions,
  books,
}: {
  siteName: string;
  logo?: ReactNode;
  intro: string;
  actions: ReactNode;
  books: HomeBook[];
}) {
  return (
    <div className="flex-1 bg-desk px-4 pb-16 sm:px-8 lg:px-14" style={DESK}>
      <header className="flex items-center gap-3 py-3.5">
        {logo}
        <span className="min-w-0 truncate text-lg font-heading">{siteName}</span>
        <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
      </header>
      <main>
        <h1 className="py-2 text-xl leading-snug font-semibold sm:text-2xl lg:text-[28px]">
          {intro}
        </h1>
        {books.length === 0 ? (
          <p className="py-10 text-lg">Chưa có gì để xem ở đây.</p>
        ) : (
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-9 pt-6">
            {books.map((book, i) => (
              <Book key={book.key} book={book} tilt={TILTS[i % TILTS.length]} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
