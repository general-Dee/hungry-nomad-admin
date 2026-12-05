import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/requireStaff';
import { shopEmailConfig } from '@/lib/shopEmail';

export const dynamic = 'force-dynamic';

/** Orders whose customer confirmation email failed (from the shop). Staff only. */
export async function GET() {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const config = shopEmailConfig();
  if (!config) return NextResponse.json({ configured: false, failures: [] });
  try {
    const response = await fetch(`${config.baseUrl}/api/staff/email-failures`, {
      headers: { Authorization: `Bearer ${config.secret}` },
      cache: 'no-store',
    });
    if (!response.ok) return NextResponse.json({ configured: true, failures: [], error: `Shop returned ${response.status}` });
    const data = (await response.json()) as { failures?: unknown[] };
    return NextResponse.json({ configured: true, failures: data.failures ?? [] });
  } catch {
    return NextResponse.json({ configured: true, failures: [], error: 'Could not reach the shop' });
  }
}
