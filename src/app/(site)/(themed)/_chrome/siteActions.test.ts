import { describe, expect, it } from 'vitest';
import { siteActions } from './siteActions';

const parent = { roleId: 'parent', permissions: [], familyId: 'f' };
const admin = { roleId: 'super_admin', permissions: [], familyId: null };
const storyOnly = { roleId: 'x', permissions: ['trips.story'], familyId: null };
const run = (
  user: typeof parent | typeof admin | typeof storyOnly | null,
  kidMode = false,
  learningOn = true,
) => {
  const { link, signOut } = siteActions({ user, kidMode, learningOn });
  return [link?.href ?? null, signOut];
};

describe('siteActions', () => {
  it('follows the role', () => {
    expect(run(null)).toEqual(['/login', false]);
    expect(run(admin)).toEqual(['/admin', true]);
    expect(run(parent)).toEqual(['/parent', true]);
  });

  it('offers no parent area to an account without a family', () => {
    expect(run(storyOnly)).toEqual([null, true]);
  });

  it('offers only the kid area in kid mode', () => {
    expect(run(parent, true)).toEqual(['/kid', false]);
    expect(run(admin, true)).toEqual(['/kid', false]);
  });

  it('ignores a leftover kid cookie without a session or the learning plugin', () => {
    expect(run(null, true)).toEqual(['/login', false]);
    expect(run(parent, true, false)).toEqual([null, true]);
  });
});
