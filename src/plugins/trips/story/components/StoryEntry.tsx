import { daysLabel, orderMoments } from '@/plugins/trips/shared';
import type { StoryPageItem, StoryPerson } from '../lib/types';
import { StoryLead } from './StoryLead';
import { StoryNotes } from './StoryNotes';

const viDate = (iso: string) => iso.split('-').reverse().join('/');

function when({ trip, day }: StoryPageItem, upcoming: boolean): string {
  if (!trip.startDate) return 'Chưa hẹn ngày';
  const date = viDate(trip.startDate);
  if (upcoming) return `Dự định ${date}`;
  return day === null ? date : `${date}, ngày ${day}`;
}

/** Text of one entry; the drawing next to it belongs to the line. */
export function StoryEntry({
  item,
  side,
  upcoming = false,
  showLead,
  people,
  writer,
}: {
  item: StoryPageItem;
  side: 'left' | 'right';
  upcoming?: boolean;
  /** The lead has no gap of its own above this entry. */
  showLead: boolean;
  people: StoryPerson[];
  writer: StoryPerson | null;
}) {
  const { trip } = item;
  return (
    <article data-block data-side={side} className="story-block">
      {showLead && <StoryLead item={item} canEdit={writer !== null} />}
      <p className="story-when">{when(item, upcoming)}</p>
      <h2>{trip.title}</h2>
      {trip.kind === 'trip' && (
        <>
          <p className="story-when">{daysLabel(trip.days)}</p>
          {trip.stops.length > 0 && (
            <ul className="story-stops">
              {trip.stops.map((stop, i) => (
                <li key={i}>
                  {stop.spot.name}
                  {stop.activity && <small>{stop.activity}</small>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {trip.moments.length > 0 && (
        <details>
          <summary>Xem cả ngày</summary>
          <ol className="story-day">
            {orderMoments(trip.moments).map((moment, i) => (
              <li key={i}>
                <time>{moment.at}</time> {moment.label}
                {moment.placeName && <small>{moment.placeName}</small>}
              </li>
            ))}
          </ol>
        </details>
      )}
      <StoryNotes tripId={trip.id} notes={trip.notes} people={people} writer={writer} />
    </article>
  );
}
