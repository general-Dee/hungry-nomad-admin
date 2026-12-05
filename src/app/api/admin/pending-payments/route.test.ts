import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';

const { mockRequireStaff } = vi.hoisted(() => ({ mockRequireStaff: vi.fn() }));
vi.mock('@/lib/requireStaff', () => ({ requireStaff: mockRequireStaff, readJson: vi.fn() }));

import { GET } from './route';

const ENV = process.env;

describe('GET /api/admin/pending-payments', () => {
  beforeEach(() => {
    process.env = { ...ENV };
    mockRequireStaff.mockResolvedValue({ user: {}, supabase: {} });
  });
  afterEach(() => {
    process.env = ENV;
    vi.unstubAllGlobals();
  });

  it('rejects non-staff', async () => {
    mockRequireStaff.mockResolvedValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    expect((await GET()).status).toBe(401);
  });

  it('is off without the secret', async () => {
    delete process.env.HN_SHOP_CRON_SECRET;
    expect(await (await GET()).json()).toEqual({ configured: false, paid_not_confirmed: 0, orders: [] });
  });

  it('proxies to the shop with the bearer secret', async () => {
    process.env.HN_SHOP_CRON_SECRET = 's3cret';
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ paid_not_confirmed: 2, orders: [{ order_id: '1' }, { order_id: '2' }] })));
    vi.stubGlobal('fetch', fetchMock);
    const body = await (await GET()).json();
    expect(body.paid_not_confirmed).toBe(2);
    expect(fetchMock.mock.calls[0][0]).toBe('https://hungrynomad.menu/api/staff/pending-payments');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer s3cret');
  });
});
