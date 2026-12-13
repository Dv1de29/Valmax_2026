import { NextResponse } from 'next/server';
import { getAdminSession, getBackendUrl } from '@/lib/adminSession';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const backendUrl = getBackendUrl();

  try {
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: data.message || data.error || 'Task not found.' }, { status: res.status });
    }
    return NextResponse.json({ task: data });
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const backendUrl = getBackendUrl();

  try {
    const body = await request.json();
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ error: data.message || data.error || 'Failed to update task.' }, { status: res.status });
    }
    return NextResponse.json({ task: data });
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Admin authentication required.' }, { status: 401 });
  }
  const { id } = await context.params;
  const backendUrl = getBackendUrl();

  try {
    const res = await fetch(`${backendUrl}/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json({ error: data.message || data.error || 'Failed to delete task.' }, { status: res.status });
    }
    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json({ error: `Cannot reach backend at ${backendUrl}.` }, { status: 502 });
  }
}

