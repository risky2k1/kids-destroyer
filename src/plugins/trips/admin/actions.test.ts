import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/core/auth/session', () => ({ requirePermission: vi.fn(async () => ({})) }));
vi.mock('@/core/supabase/server', () => ({ createClient: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { requirePermission } from '@/core/auth/session';
import { resolveMapsLink } from './actions';

const FAIL = { ok: false, error: 'Không đọc được toạ độ, hãy bấm lên bản đồ' };
const redirectTo = (location: string | null) =>
  new Response(null, { status: 302, headers: location ? { location } : {} });

describe('resolveMapsLink', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('checks the permission first', async () => {
    await resolveMapsLink('https://maps.app.goo.gl/x');
    expect(requirePermission).toHaveBeenCalledWith('trips.manage');
  });

  it('refuses a non-Google first hop without fetching', async () => {
    expect(await resolveMapsLink('http://169.254.169.254/latest')).toEqual(FAIL);
    expect(await resolveMapsLink('file:///etc/passwd')).toEqual(FAIL);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reads coords straight from a full link without fetching', async () => {
    expect(await resolveMapsLink('https://www.google.com/maps/@21.5,105.25,15z')).toEqual({
      ok: true,
      lat: 21.5,
      lng: 105.25,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('follows a Google → Google chain to the coords', async () => {
    fetchMock
      .mockResolvedValueOnce(redirectTo('https://goo.gl/maps/y'))
      .mockResolvedValueOnce(
        redirectTo('https://www.google.com/maps/place/X/data=!3d22.33!4d103.84'),
      );
    expect(await resolveMapsLink('https://maps.app.goo.gl/x')).toEqual({
      ok: true,
      lat: 22.33,
      lng: 103.84,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: 'manual' });
  });

  it('stops at a redirect to a non-Google host', async () => {
    fetchMock.mockResolvedValueOnce(redirectTo('https://evil.io/@1,2'));
    expect(await resolveMapsLink('https://maps.app.goo.gl/x')).toEqual(FAIL);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up after 5 hops', async () => {
    fetchMock.mockImplementation(async () => redirectTo('https://goo.gl/maps/again'));
    expect(await resolveMapsLink('https://maps.app.goo.gl/x')).toEqual(FAIL);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('stops at a 3xx without Location', async () => {
    fetchMock.mockResolvedValueOnce(redirectTo(null));
    expect(await resolveMapsLink('https://maps.app.goo.gl/x')).toEqual(FAIL);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fails softly on a network error', async () => {
    fetchMock.mockRejectedValueOnce(new Error('timeout'));
    expect(await resolveMapsLink('https://maps.app.goo.gl/x')).toEqual(FAIL);
  });
});
