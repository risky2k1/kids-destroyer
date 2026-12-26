import { describe, expect, it } from 'vitest';
import { showcaseItems } from '@/core/modules';
import { PLUGINS } from '@/plugins/registry';

const hrefs = (disabled: string[]) => showcaseItems(PLUGINS, disabled).map((i) => i.href);

describe('showcaseItems', () => {
  it('lists public projects in plugin order, without the private letter', () => {
    expect(hrefs([])).toEqual([
      '/parent',
      '/di-dau',
      '/chuyen-di',
      '/chuyen-hai-dua',
      '/rose',
      '/xmas-tree',
      '/forest',
    ]);
  });

  it('drops every project of a disabled plugin', () => {
    expect(hrefs(['love-letter', 'kids-learning'])).toEqual([
      '/di-dau',
      '/chuyen-di',
      '/chuyen-hai-dua',
      '/forest',
    ]);
    expect(hrefs(PLUGINS.map((p) => p.id))).toEqual([]);
  });
});
