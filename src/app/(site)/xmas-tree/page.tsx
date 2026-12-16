import { requireModule } from '@/core/modules/server';
import { shareMeta } from '@/packages/seo';
import { XMAS_TREE_PATH, XmasTreeView } from '@/plugins/love-letter/xmas-tree';

export const metadata = shareMeta({
  title: 'Language of Love — Christmas Tree',
  description: '"I love you" in 117 languages, grown into a Christmas tree.',
  path: XMAS_TREE_PATH,
  index: false,
});

export default async function Page() {
  await requireModule('love-letter');
  return <XmasTreeView />;
}
