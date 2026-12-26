'use client';

import { Fragment, useMemo } from 'react';
import Link from 'next/link';
import { PATHS } from '@/core/routes';
import { TRIPS_PATHS } from '@/plugins/trips/shared';
import { useAutoTell } from '../hooks/useAutoTell';
import { usePenLine, type Drawing } from '../hooks/usePenLine';
import { DOODLES, STEAMY } from '../lib/doodles';
import type { Pt } from '../lib/penPath';
import type { Ink, StoryPage, StoryPerson, StoryShape } from '../lib/types';
import { JoinForm } from './JoinForm';
import { SettingsDialog } from './SettingsDialog';
import { StoryEntry } from './StoryEntry';
import { StoryLead } from './StoryLead';

const INKS: Ink[] = ['blue', 'pink'];

export type StoryProps = {
  story: StoryPage;
  people: StoryPerson[];
  me: { userId: string; displayName: string };
  /** YYYY-MM-DD in Vietnam. */
  today: string;
  canManage: boolean;
  /** One-stroke outlines of the provinces in this story, by code. */
  provinceShapes: Record<string, Pt[]>;
  /** Nobody has set the start date yet. */
  askStart?: boolean;
};

function drawingOf(shape: StoryShape, provinces: StoryProps['provinceShapes']): Drawing {
  if (shape.kind === 'doodle') return { points: DOODLES[shape.key], steam: STEAMY[shape.key] };
  const points = provinces[shape.code];
  return points ? { points, upright: true } : { points: DOODLES.heart };
}

/** Even blocks have their drawing on the left, so their text is on the right. */
const sideOf = (index: number) => (index % 2 ? 'left' : 'right');

export function Story({
  story,
  people,
  me,
  today,
  canManage,
  provinceShapes,
  askStart = false,
}: StoryProps) {
  const { past, upcoming, startedOn, todayDay } = story;
  const drawings = useMemo(
    () => [...story.past, ...story.upcoming].map((item) => drawingOf(item.shape, provinceShapes)),
    [story, provinceShapes],
  );
  const { layout, lane, ink, pen, counter } = usePenLine(story, today, drawings);
  const { telling, toggle, button } = useAutoTell();

  const writer = people.find((p) => p.userId === me.userId) ?? null;
  const freeInks = INKS.filter((color) => !people.some((p) => p.ink === color));
  const empty = past.length + upcoming.length === 0;

  return (
    <main className="story">
      <div className="story-bar">
        {todayDay !== null && (
          <span ref={counter} className="story-counter" aria-hidden>
            Ngày {todayDay}
          </span>
        )}
        {!empty && (
          <button
            ref={button}
            type="button"
            className="story-button story-tell"
            aria-pressed={telling}
            onClick={toggle}
          >
            {telling ? 'Dừng' : 'Tự kể'}
          </button>
        )}
        {writer && (
          <SettingsDialog name={writer.name} startedOn={startedOn ?? today} today={today} />
        )}
      </div>

      <header className="story-head">
        <Link href={PATHS.home} className="story-link">
          ← Trang chủ
        </Link>
        <h1>Chuyện hai đứa</h1>
        {people.length > 0 && (
          <p className="story-people">
            {people.map((p, i) => (
              <Fragment key={p.userId}>
                {i > 0 && ' và '}
                <span data-ink={p.ink}>{p.name}</span>
              </Fragment>
            ))}
          </p>
        )}
      </header>

      {!writer && freeInks.length > 0 && (
        <JoinForm
          name={me.displayName}
          inks={freeInks}
          startedOn={askStart ? (startedOn ?? today) : null}
          today={today}
        />
      )}

      <div ref={lane} className="story-lane">
        <svg
          aria-hidden="true"
          className="story-line"
          width={layout?.width ?? 0}
          height={layout?.path.height ?? 0}
        >
          {layout && (
            <>
              <path className="story-pencil" d={layout.ink} />
              <path className="story-dashed" d={layout.dashed} />
              <path
                ref={ink}
                className="story-inked"
                d={layout.ink}
                pathLength={layout.trace.total}
                strokeDasharray={layout.trace.total}
              />
              {layout.path.steam.map(({ entry, paths }) => (
                <g key={entry} data-steam className="story-steam">
                  {paths.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </g>
              ))}
              <g ref={pen} className="story-pen">
                <path d="M0 0 4-11 24-31l7 7L11-4Z" />
                <path d="M0 0 4-11l7 7Z" />
              </g>
            </>
          )}
        </svg>

        {past.map((item, i) => (
          <Fragment key={item.trip.id}>
            {i > 0 && (item.lead || writer) && (
              <div data-lead={i} data-side={sideOf(i)} className="story-gap">
                <StoryLead item={item} canEdit={writer !== null} />
              </div>
            )}
            <StoryEntry
              item={item}
              side={sideOf(i)}
              showLead={i === 0}
              people={people}
              writer={writer}
            />
          </Fragment>
        ))}

        <section data-block data-side={sideOf(past.length)} className="story-block">
          {empty ? (
            <>
              <p>Chưa có trang nào. Cho một buổi đi chơi vào truyện nhé.</p>
              {canManage && (
                <Link href={TRIPS_PATHS.admin} className="story-link">
                  Chọn buổi đi chơi
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="story-when">Hôm nay</p>
              {todayDay !== null && <h2>Ngày {todayDay}</h2>}
            </>
          )}
        </section>

        {upcoming.map((item, i) => (
          <StoryEntry
            key={item.trip.id}
            item={item}
            side={sideOf(past.length + 1 + i)}
            upcoming
            showLead
            people={people}
            writer={writer}
          />
        ))}
      </div>
    </main>
  );
}
