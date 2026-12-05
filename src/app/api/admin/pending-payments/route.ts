import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/requireStaff';
import { shopEmailConfig } from '@/lib/shopEmail';

export const dynamic = 'force-dynamic';

/**
 * Paid on Paystack (last 7 days) but not marked paid in the shop, for the
 * dashboard card. Staff only; asks the shop's secret-protected endpoint.
 */
export async function GET() {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const config = shopEmailConfig();
  if (!config) return NextResponse.json({ configured: false, paid_not_confirmed: 0, orders: [] });
  try {
    const response = await fetch(`${config.baseUrl}/api/staff/pending-payments`, {
      headers: { Authorization: `Bearer ${config.secret}` },
      cache: 'no-store',
    });
    if (!response.ok) return NextResponse.json({ configured: true, paid_not_confirmed: 0, orders: [], error: `Shop returned ${response.status}` });
    const data = (await response.json()) as { paid_not_confirmed?: number; orders?: unknown[] };
    return NextResponse.json({ configured: true, paid_not_confirmed: data.paid_not_confirmed ?? 0, orders: data.orders ?? [] });
  } catch {
    return NextResponse.json({ configured: true, paid_not_confirmed: 0, orders: [], error: 'Could not reach the shop' });
  }
}
