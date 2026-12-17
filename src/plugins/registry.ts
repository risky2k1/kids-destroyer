import type { ModuleManifest } from '@/core/modules';
import { kidsLearningManifest } from './kids-learning/manifest';
import { loveLetterManifest } from './love-letter/manifest';
import { placesManifest } from './places/manifest';
import { tripsManifest } from './trips/manifest';
import { swordXStaffManifest } from './sword-x-staff/manifest';
import { lastLightManifest } from './last-light/manifest';

/** Feature plugins, in sidebar order. */
export const PLUGINS: ModuleManifest[] = [
  kidsLearningManifest,
  swordXStaffManifest,
  placesManifest,
  tripsManifest,
  loveLetterManifest,
  lastLightManifest,
];
