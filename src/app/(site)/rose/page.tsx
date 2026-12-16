import { requireModule } from '@/core/modules/server';
import { shareMeta } from '@/packages/seo';
import { ROSE_PATH, RoseView } from '@/plugins/love-letter/rose';

export const metadata = shareMeta({
  title: 'Language of Love',
  description: '"I love you" in many languages, grown into a rose.',
  path: ROSE_PATH,
  index: false,
});

export default async function Page() {
  await requireModule('love-letter');
  return <RoseView />;
}
