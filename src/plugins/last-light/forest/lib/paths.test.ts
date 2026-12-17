import { describe, expect, it } from 'vitest';
import { FOREST_PATH } from './paths';

describe('forest paths', () => {
  it('exposes /forest', () => {
    expect(FOREST_PATH).toBe('/forest');
  });
});
