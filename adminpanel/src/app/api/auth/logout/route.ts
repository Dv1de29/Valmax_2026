import { NextResponse } from 'next/server';
import { clearAdminSessionCookie, getAdminSession, getBackendUrl } from '@/lib/adminSession';

export async function POST() {
  const session = await getAdminSession();
  if (session?.refreshToken) {
    await fetch(`${getBackendUrl()}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    }).catch(() => {});
  }

  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
