import type { ModuleManifest } from './nav';

/** One project on the public home page. */
export type ShowcaseItem = {
  /** Picks the cover art in app/(site)/_home. */
  key: string;
  kind: 'Vở' | 'Tặng';
  title: string;
  description: string;
  href: string;
  /** Literal Tailwind class so the scanner sees it. */
  coverClass: string;
  needsLogin?: boolean;
};

/** Enabled modules' projects, in module order. */
export function showcaseItems(
  modules: ModuleManifest[],
  disabledIds: readonly string[],
): ShowcaseItem[] {
  return modules.filter((m) => !disabledIds.includes(m.id)).flatMap((m) => m.showcase ?? []);
}
