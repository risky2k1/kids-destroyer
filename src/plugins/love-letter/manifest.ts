import type { ModuleManifest } from '@/core/modules';
import { ROSE_PATH } from './rose/lib/paths';
import { XMAS_TREE_PATH } from './xmas-tree/lib/paths';

export const loveLetterManifest: ModuleManifest = {
  id: 'love-letter',
  name: 'Quà tặng',
  description: 'Thư, hoa hồng và cây thông 3D viết bằng chữ',
  version: '1.0.0',
  permissions: [],
  nav: [],
  // The letter (/for-you) is private: reachable by link, never listed here.
  showcase: [
    {
      key: 'rose',
      kind: 'Tặng',
      title: 'Hoa hồng',
      description: '“I love you” thành bông hoa',
      href: ROSE_PATH,
      coverClass: 'bg-[#05030a]',
    },
    {
      key: 'xmas-tree',
      kind: 'Tặng',
      title: 'Cây thông Noel',
      description: '“I love you” thành cây thông',
      href: XMAS_TREE_PATH,
      coverClass: 'bg-[#0b2a1c]',
    },
  ],
};
