import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextResponse } from 'next/server';

const { mockRequireStaff } = vi.hoisted(() => ({ mockRequireStaff: vi.fn() }));
vi.mock('@/lib/requireStaff', () => ({ requireStaff: mockRequireStaff, readJson: vi.fn() }));

import { GET } from './route';
import { POST } from '../orders/[id]/resend-confirmation/route';

const ENV = process.env;

describe('shop email proxy routes', () => {
  beforeEach(() => {
    process.env = { ...ENV };
    mockRequireStaff.mockResolvedValue({ user: {}, supabase: {} });
  });
  afterEach(() => {
    process.env = ENV;
    vi.restoreAllMocks();
  });

  it('rejects non-staff', async () => {
    mockRequireStaff.mockResolvedValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    expect((await GET()).status).toBe(401);
    expect((await POST(new Request('http://x'), { params: { id: '1' } })).status).toBe(401);
  });

  it('reports not configured and returns no failures without the secret', async () => {
    delete process.env.HN_SHOP_CRON_SECRET;
    const body = await (await GET()).json();
    expect(body).toEqual({ configured: false, failures: [] });
    expect((await POST(new Request('http://x'), { params: { id: '1' } })).status).toBe(503);
  });

  it('proxies to the shop with the bearer secret', async () => {
    process.env.HN_SHOP_CRON_SECRET = 's3cret';
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ failures: [{ order_id: '5' }] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const body = await (await GET()).json();
    expect(body.failures).toEqual([{ order_id: '5' }]);
    expect(fetchMock.mock.calls[0][0]).toBe('https://hungrynomad.menu/api/staff/email-failures');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer s3cret');
    vi.unstubAllGlobals();
  });

  it('validates the order id on resend', async () => {
    process.env.HN_SHOP_CRON_SECRET = 's3cret';
    expect((await POST(new Request('http://x'), { params: { id: 'abc' } })).status).toBe(400);
  });
});
