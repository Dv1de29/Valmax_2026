'use client';

import React, { useState } from 'react';
import type { AdminUser } from '@/lib/adminSession';
import { TopHeader } from '@/components/TopHeader';
import { AdminLoginPanel } from '@/components/AdminLoginPanel';
import { TaskInserter } from '@/components/TaskInserter';
import { AiTaskAssistant } from '@/components/AiTaskAssistant';
import { LiveTasksPanel } from '@/components/LiveTasksPanel';
import styles from '@/app/page.module.css';

interface AdminWorkspaceProps {
  initialUser: AdminUser | null;
}

export function AdminWorkspace({ initialUser }: AdminWorkspaceProps) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(initialUser);
  const [refreshToken, setRefreshToken] = useState(0);

  const bumpTasks = () => setRefreshToken((n) => n + 1);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAdminUser(null);
  };

  return (
    <div className={styles.shell}>
      <TopHeader
        statusLabel="Admin Auth Required"
        adminUser={adminUser}
        onLogout={handleLogout}
      />

      <main className={`container ${adminUser ? styles.mainWide : styles.main}`}>
        <section className={styles.heroHeader}>
          <div className={styles.festivalBadge}>
            <span className={styles.festivalBadgeDot} aria-hidden="true" />
            <span>BP!F VI · FESTIVAL CONTROL ROOM</span>
          </div>
          <h1 className={styles.heroTitle}>BP!F VI Admin</h1>
          <p className={styles.heroSubtitle}>
            {adminUser
              ? 'Insert tasks manually or ask the MCP AI Assistant to create, edit, pause, and delete festival tasks live.'
              : 'Sign in with a verified ADMIN account to manage and publish festival tasks.'}
          </p>
        </section>

        {adminUser ? (
          <div className={styles.dashboardGrid}>
            <TaskInserter onTaskCreated={bumpTasks} />
            <div className={styles.sideStack}>
              <AiTaskAssistant onTasksMutated={bumpTasks} />
              <LiveTasksPanel refreshToken={refreshToken} />
            </div>
          </div>
        ) : (
          <div className={styles.inserterWrap}>
            <AdminLoginPanel onAuthenticated={setAdminUser} />
          </div>
        )}
      </main>
    </div>
  );
}
