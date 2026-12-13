'use client';

import React, { useState } from 'react';
import type { AdminUser } from '@/lib/adminSession';
import type { TaskDraft } from '@/types/task';
import { TopHeader } from '@/components/TopHeader';
import { AdminLoginPanel } from '@/components/AdminLoginPanel';
import { TaskInserter, type IncomingTaskDraft } from '@/components/TaskInserter';
import { AiTaskAssistant } from '@/components/AiTaskAssistant';
import { LiveTasksPanel } from '@/components/LiveTasksPanel';
import styles from '@/app/page.module.css';

interface AdminWorkspaceProps {
  initialUser: AdminUser | null;
}

export function AdminWorkspace({ initialUser }: AdminWorkspaceProps) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(initialUser);
  const [refreshToken, setRefreshToken] = useState(0);
  const [draftTask, setDraftTask] = useState<IncomingTaskDraft | null>(null);

  const bumpTasks = () => setRefreshToken((n) => n + 1);

  const handlePopulateDraft = (data: TaskDraft) => {
    setDraftTask((prev) => ({ version: (prev?.version ?? 0) + 1, data }));
  };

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
              ? 'Ask the AI Assistant to pre-fill task fields for review, then click Insert Task to publish.'
              : 'Sign in with a verified ADMIN account to manage and publish festival tasks.'}
          </p>
        </section>

        {adminUser ? (
          <div className={styles.workspaceStack}>
            <div className={styles.dashboardGrid}>
              <TaskInserter draftTask={draftTask} onTaskCreated={bumpTasks} />
              <div className={styles.stickyAssistant}>
                <AiTaskAssistant onPopulateDraft={handlePopulateDraft} />
              </div>
            </div>
            <LiveTasksPanel refreshToken={refreshToken} />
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
