import React from 'react';
import { getAdminSession } from '@/lib/adminSession';
import { AdminWorkspace } from '@/components/AdminWorkspace';

export default async function AdminPanelPage() {
  const session = await getAdminSession();
  return <AdminWorkspace initialUser={session?.user ?? null} />;
}
