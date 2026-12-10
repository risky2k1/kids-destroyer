import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VnMap } from './VnMap';

const count = (html: string, s: string) => html.split(s).length - 1;

describe('VnMap', () => {
  it('exposes no buttons when display-only', () => {
    const html = renderToStaticMarkup(createElement(VnMap, { pins: [], focus: 'pins' }));
    expect(html).toContain('role="img"');
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('tabindex');
    expect(html).not.toContain('cursor-pointer');
  });

  it('makes every province a button when clickable', () => {
    for (const props of [{ onProvinceClick: () => {} }, { onMapClick: () => {} }]) {
      const html = renderToStaticMarkup(createElement(VnMap, props));
      expect(count(html, 'role="button"')).toBe(34);
      expect(count(html, 'tabindex="0"')).toBe(34);
      expect(html).not.toContain('role="img"');
    }
  });
});
