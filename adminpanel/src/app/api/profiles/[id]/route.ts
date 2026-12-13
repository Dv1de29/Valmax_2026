import { NextResponse } from 'next/server';
import { getAdminSession, getBackendUrl } from '@/lib/adminSession';

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  const backendUrl = getBackendUrl();

  try {
    const res = await fetch(`${backendUrl}/api/admin/profiles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    if (res.status === 204 || res.ok) {
      return NextResponse.json({ deleted: true });
    }
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(
      { error: data.message || data.error || 'Failed to delete profile.' },
      { status: res.status },
    );
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}
