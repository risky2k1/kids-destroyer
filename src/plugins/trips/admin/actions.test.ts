import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/core/auth/session', () => ({ requirePermission: vi.fn(async () => ({})) }));
vi.mock('@/core/supabase/server', () => ({ createClient: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { requirePermission } from '@/core/auth/session';
import { createClient } from '@/core/supabase/server';
import {
  createSpot,
  deleteSpot,
  resolveMapsLink,
  saveProvinceHighlights,
  saveTrip,
} from './actions';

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

  it('reads a bare coordinate pair without fetching', async () => {
    expect(await resolveMapsLink('21.0285, 105.8542')).toEqual({
      ok: true,
      lat: 21.0285,
      lng: 105.8542,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses text that is neither a link nor a pair', async () => {
    expect(await resolveMapsLink('Hà Nội')).toEqual(FAIL);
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

describe('saveProvinceHighlights', () => {
  const update = vi.fn();
  const mockDb = (rows: { code: string }[] | null, error: { code?: string } | null = null) => {
    const select = vi.fn(async () => ({ data: rows, error }));
    const eq = vi.fn(() => ({ select }));
    update.mockReturnValue({ eq });
    vi.mocked(createClient).mockResolvedValue({
      from: () => ({ update }),
    } as unknown as Awaited<ReturnType<typeof createClient>>);
    return { eq };
  };
  const form = (code: string, highlights: string) => {
    const fd = new FormData();
    fd.set('code', code);
    fd.set('highlights', highlights);
    return fd;
  };
  beforeEach(() => {
    update.mockReset();
    vi.mocked(requirePermission).mockClear();
  });

  it('checks the permission first', async () => {
    mockDb([{ code: '12' }]);
    await saveProvinceHighlights({ ok: true }, form('12', 'x'));
    expect(requirePermission).toHaveBeenCalledWith('trips.manage');
  });

  it('rejects more than 1000 chars without touching the DB', async () => {
    mockDb([{ code: '12' }]);
    expect(await saveProvinceHighlights({ ok: true }, form('12', 'a'.repeat(1001)))).toEqual({
      ok: false,
      error: 'Tối đa 1000 ký tự',
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('saves an empty string as null', async () => {
    const { eq } = mockDb([{ code: '12' }]);
    expect(await saveProvinceHighlights({ ok: true }, form('12', '  '))).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ highlights: null });
    expect(eq).toHaveBeenCalledWith('code', '12');
  });

  it('reports an unknown code (0 rows updated)', async () => {
    mockDb([]);
    expect(await saveProvinceHighlights({ ok: true }, form('99', 'x'))).toEqual({
      ok: false,
      error: 'Không tìm thấy',
    });
  });
});

describe('foreign-key (23503) messages', () => {
  const fk = { data: null, error: { code: '23503' } };
  const chain = {
    insert: () => chain,
    select: () => chain,
    single: async () => fk,
    delete: () => chain,
    eq: async () => fk,
  };
  const form = (values: Record<string, string>) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(values)) fd.set(k, v);
    return fd;
  };
  beforeEach(() => {
    vi.mocked(createClient).mockResolvedValue({
      rpc: async () => fk,
      from: () => chain,
    } as unknown as Awaited<ReturnType<typeof createClient>>);
  });

  it('saveTrip: refuses a form whose stops never loaded, without touching the DB', async () => {
    const rpc = vi.fn();
    vi.mocked(createClient).mockResolvedValue({ rpc } as unknown as Awaited<
      ReturnType<typeof createClient>
    >);
    const fd = form({ kind: 'trip', title: 'T', status: 'planned', days: '2' });
    expect(await saveTrip({ ok: true }, fd)).toEqual({
      ok: false,
      error: 'Danh sách điểm chưa tải xong, hãy thử lại',
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('saveTrip: refuses an outing without saving it', async () => {
    const rpc = vi.fn();
    vi.mocked(createClient).mockResolvedValue({ rpc } as unknown as Awaited<
      ReturnType<typeof createClient>
    >);
    const fd = form({
      kind: 'outing',
      title: 'Đi ăn',
      status: 'planned',
      startDate: '2026-12-13',
      moments: '[]',
    });
    expect(await saveTrip({ ok: true }, fd)).toEqual({
      ok: false,
      error: 'Dữ liệu không hợp lệ',
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('saveTrip: a stop whose spot is gone', async () => {
    const fd = form({ kind: 'trip', title: 'T', status: 'planned', days: '2', stops: '[]' });
    expect(await saveTrip({ ok: true }, fd)).toEqual({
      ok: false,
      error: 'Có điểm không còn tồn tại, hãy tải lại trang',
    });
  });

  it('createSpot: an unknown province', async () => {
    const fd = form({ name: 'A', lat: '21', lng: '105', provinceCode: '99' });
    expect(await createSpot({ ok: true }, fd)).toEqual({ ok: false, error: 'Tỉnh không hợp lệ' });
  });

  it('deleteSpot: a spot still used by a trip', async () => {
    expect(await deleteSpot('123e4567-e89b-42d3-a456-426614174000')).toEqual({
      ok: false,
      error: 'Điểm này đang có trong chuyến đi',
    });
  });
});
