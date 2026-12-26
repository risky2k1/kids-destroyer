import 'server-only';
import { Playpen_Sans } from 'next/font/google';
import { ADMIN_ACCESS, can } from '@/core/acl/access';
import type { CurrentUser } from '@/core/auth/session';
import { VN_MAP } from '@/plugins/trips/shared/server';
import { Story } from './components/Story';
import { provinceDoodle } from './lib/doodles';
import { buildStory, vnToday } from './lib/entries';
import { toStoryPage } from './lib/page';
import { getStory } from './queries';
import './story.css';

const playpen = Playpen_Sans({
  variable: '--font-story',
  subsets: ['latin', 'vietnamese'],
  preload: false,
});

export async function StoryView({ user }: { user: CurrentUser }) {
  const { trips, people, startedOn } = await getStory();
  const today = vnToday();
  const story = buildStory(trips, startedOn, today);
  const codes = new Set(
    [...story.past, ...story.upcoming].flatMap(({ shape }) =>
      shape.kind === 'province' ? [shape.code] : [],
    ),
  );
  // Only the outlines in use go to the browser, not the whole map.
  const provinceShapes = Object.fromEntries(
    VN_MAP.provinces.filter((p) => codes.has(p.code)).map((p) => [p.code, provinceDoodle(p.rings)]),
  );
  return (
    <div className={playpen.variable}>
      <Story
        story={toStoryPage(story)}
        people={people}
        me={{ userId: user.id, displayName: user.displayName }}
        today={today}
        canManage={can(user, 'trips.manage') && can(user, ADMIN_ACCESS)}
        provinceShapes={provinceShapes}
        askStart={startedOn === null}
      />
    </div>
  );
}
