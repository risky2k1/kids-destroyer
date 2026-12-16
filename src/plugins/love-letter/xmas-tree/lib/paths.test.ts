import { describe, expect, it } from 'vitest';
import { XMAS_TREE_PATH } from './paths';

describe('xmas-tree paths', () => {
  it('exposes /xmas-tree', () => {
    expect(XMAS_TREE_PATH).toBe('/xmas-tree');
  });
});
