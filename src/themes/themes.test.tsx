import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { showcaseItems, type ShowcaseItem } from '@/core/modules';
import { PLUGINS } from '@/plugins/registry';

vi.mock('next/font/google', () => ({ Playpen_Sans: () => ({ variable: 'font-var' }) }));
const { activeTheme } = await import('./index');
const home = (items: ShowcaseItem[]) =>
  renderToStaticMarkup(<activeTheme.Home intro="Xin chào" items={items} />);

describe('active theme', () => {
  it('carries its font and token scope', () => {
    expect(activeTheme.className).toBe('font-var theme-notebooks');
  });

  it('shows and links every project under one h1', () => {
    const items = showcaseItems(PLUGINS, []);
    const html = home(items);
    for (const item of items) {
      expect(html).toContain(`href="${item.href}"`);
      expect(html).toContain(item.title);
    }
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('Cần đăng nhập');
  });

  it('handles an empty list and a project without cover art', () => {
    expect(home([])).toContain('Chưa có gì để xem ở đây.');
    const item: ShowcaseItem = {
      key: 'no-art',
      kind: 'app',
      title: 'Mới',
      description: 'Chưa vẽ bìa',
      href: '/moi',
      tone: 'blue',
    };
    expect(home([item])).toContain('href="/moi"');
  });

  it('frames pages with a home link, actions and content', () => {
    const html = renderToStaticMarkup(
      <activeTheme.Layout siteName="phmtuns" logoUrl={null} actions={<b>nút</b>}>
        <p>nội dung</p>
      </activeTheme.Layout>,
    );
    expect(html).toContain('href="/"');
    for (const text of ['phmtuns', 'nút', 'nội dung']) expect(html).toContain(text);
    expect(html).not.toContain('<h1');
  });
});
