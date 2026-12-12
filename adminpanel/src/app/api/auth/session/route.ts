import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/adminSession';

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({ user: session?.user ?? null });
}
