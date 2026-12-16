import { describe, expect, it } from 'vitest';
import { ROSE_PATH } from './paths';

describe('rose paths', () => {
  it('rose url is /rose', () => {
    expect(ROSE_PATH).toBe('/rose');
  });
});
