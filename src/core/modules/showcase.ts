import type { ModuleManifest } from './nav';

/** Named, not a class: each theme picks its own colours. */
export type ShowcaseTone = 'blue' | 'yellow' | 'green' | 'night' | 'pine';

/** One project on the public home page. */
export type ShowcaseItem = {
  /** Picks the cover art in the theme. */
  key: string;
  kind: 'app' | 'gift' | 'game';
  title: string;
  description: string;
  href: string;
  tone: ShowcaseTone;
  needsLogin?: boolean;
};

/** Enabled modules' projects, in module order. */
export function showcaseItems(
  modules: ModuleManifest[],
  disabledIds: readonly string[],
): ShowcaseItem[] {
  return modules.filter((m) => !disabledIds.includes(m.id)).flatMap((m) => m.showcase ?? []);
}
