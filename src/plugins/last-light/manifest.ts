import type { ModuleManifest } from '@/core/modules';
import { FOREST_PATH } from './forest/lib/paths';

export const lastLightManifest: ModuleManifest = {
  id: 'last-light',
  name: 'Ánh sáng cuối cùng',
  description: 'Cầm đuốc đi lạc trong rừng tối',
  version: '1.0.0',
  permissions: [],
  nav: [],
  showcase: [
    {
      key: 'forest',
      kind: 'game',
      title: 'Ánh sáng cuối cùng',
      description: 'Cầm đuốc đi lạc trong rừng tối',
      href: FOREST_PATH,
      tone: 'night',
    },
  ],
};
