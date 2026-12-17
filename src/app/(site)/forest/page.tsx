import { requireModule } from '@/core/modules/server';
import { shareMeta } from '@/packages/seo';
import { FOREST_PATH, ForestView } from '@/plugins/last-light/forest';

export const metadata = shareMeta({
  title: 'The Last Light',
  description: 'A small torch in a forest that watches back.',
  path: FOREST_PATH,
  index: false,
});

export default async function Page() {
  await requireModule('last-light');
  return <ForestView />;
}
