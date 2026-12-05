// Server-only helper: the customer shop (hungrynomad.menu) records orders whose
// confirmation email failed and can resend them. This app calls those endpoints
// from its own server with a shared secret, so the secret never reaches the
// browser. Without HN_SHOP_CRON_SECRET the feature is simply off.
export function shopEmailConfig(): { baseUrl: string; secret: string } | null {
  const secret = process.env.HN_SHOP_CRON_SECRET;
  if (!secret) return null;
  return { baseUrl: (process.env.HN_SHOP_URL || 'https://hungrynomad.menu').replace(/\/$/, ''), secret };
}
