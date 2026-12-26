import { Map, Route } from 'lucide-react';
import type { ModuleManifest } from '@/core/modules';
import { TRIPS_PATHS } from './shared/lib/paths';

export const tripsManifest: ModuleManifest = {
  id: 'trips',
  name: 'Chuyến đi',
  description: 'Bản đồ các chuyến đã đi và dự định',
  version: '1.0.0',
  permissions: [
    { key: 'trips.manage', label: 'Quản lý chuyến đi' },
    { key: 'trips.story', label: 'Xem và viết Chuyện hai đứa' },
  ],
  showcase: [
    {
      key: 'trips',
      kind: 'app',
      title: 'Chuyến đi',
      description: 'Nơi đã đi và sắp đi',
      href: TRIPS_PATHS.public,
      tone: 'green',
    },
    {
      key: 'story',
      kind: 'app',
      title: 'Chuyện hai đứa',
      description: 'Một nét bút, viết mãi chưa xong',
      href: TRIPS_PATHS.story,
      tone: 'blue',
      needsLogin: true,
    },
  ],
  nav: [
    {
      group: 'apps',
      key: 'trips',
      label: 'Chuyến đi',
      href: TRIPS_PATHS.admin,
      icon: Route,
      iconClass: 'text-chart-4',
      permission: 'trips.manage',
    },
    {
      group: 'apps',
      key: 'trips-provinces',
      label: 'Tỉnh',
      href: TRIPS_PATHS.provinces,
      icon: Map,
      iconClass: 'text-chart-4',
      permission: 'trips.manage',
    },
  ],
};
