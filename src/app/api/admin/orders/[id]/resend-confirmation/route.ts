import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/requireStaff';
import { shopEmailConfig } from '@/lib/shopEmail';

export const dynamic = 'force-dynamic';

/** Resend the customer's order confirmation email (staff only). */
export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const orderId = Number(params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
  }
  const config = shopEmailConfig();
  if (!config) return NextResponse.json({ error: 'Resending is not set up yet (HN_SHOP_CRON_SECRET missing).' }, { status: 503 });

  try {
    const response = await fetch(`${config.baseUrl}/api/staff/orders/${orderId}/resend-confirmation`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.secret}` },
      cache: 'no-store',
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string; success?: boolean };
    if (!response.ok) return NextResponse.json({ error: data.error || `Shop returned ${response.status}` }, { status: 502 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Could not reach the shop' }, { status: 502 });
  }
}
