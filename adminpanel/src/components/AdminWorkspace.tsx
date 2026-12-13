'use client';

import React, { useState } from 'react';
import type { AdminUser } from '@/lib/adminSession';
import type { TaskDraft } from '@/types/task';
import { TopHeader } from '@/components/TopHeader';
import { AdminLoginPanel } from '@/components/AdminLoginPanel';
import { TaskInserter, type IncomingTaskDraft } from '@/components/TaskInserter';
import { ProfileInserter } from '@/components/ProfileInserter';
import { AiTaskAssistant } from '@/components/AiTaskAssistant';
import { LiveTasksPanel } from '@/components/LiveTasksPanel';
import { LiveProfilesPanel } from '@/components/LiveProfilesPanel';
import styles from '@/app/page.module.css';

interface AdminWorkspaceProps {
  initialUser: AdminUser | null;
}

type WorkspaceView = 'all' | 'tasks' | 'profiles';

export function AdminWorkspace({ initialUser }: AdminWorkspaceProps) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(initialUser);
  const [view, setView] = useState<WorkspaceView>('all');
  const [taskRefreshToken, setTaskRefreshToken] = useState(0);
  const [profileRefreshToken, setProfileRefreshToken] = useState(0);
  const [draftTask, setDraftTask] = useState<IncomingTaskDraft | null>(null);

  const bumpTasks = () => setTaskRefreshToken((n) => n + 1);
  const bumpProfiles = () => setProfileRefreshToken((n) => n + 1);

  const handlePopulateDraft = (data: TaskDraft) => {
    setDraftTask((prev) => ({ version: (prev?.version ?? 0) + 1, data }));
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAdminUser(null);
  };

  const handleAuthExpired = () => {
    setAdminUser(null);
  };

  const showTasks = view === 'all' || view === 'tasks';
  const showProfiles = view === 'all' || view === 'profiles';

  return (
    <div className={styles.shell}>
      <TopHeader
        statusLabel="Admin Auth Required"
        adminUser={adminUser}
        onLogout={handleLogout}
      />

      <main className={`container ${adminUser ? styles.mainWide : styles.main}`}>
        <section className={styles.heroBar}>
          <div className={styles.heroHeader}>
            <div className={styles.festivalBadge}>
              <span className={styles.festivalBadgeDot} aria-hidden="true" />
              <span>VALMAX · NIBIRU 2026 CONTROL ROOM</span>
            </div>
            <h1 className={styles.heroTitle}>Valmax Admin Panel</h1>
            <p className={styles.heroSubtitle}>
              {adminUser
                ? 'Create and publish festival quests with AI drafting, or provision player profiles and archetypes.'
                : 'Sign in with a verified ADMIN account to manage festival tasks and user profiles.'}
            </p>
          </div>

          {adminUser && (
            <div className={styles.modeTabs} role="tablist" aria-label="Admin workspace view">
              {(
                [
                  { id: 'all', label: 'All Sections' },
                  { id: 'tasks', label: 'Tasks & Quests' },
                  { id: 'profiles', label: 'Profiles' },
                ] as const
              ).map((tab) => {
                const active = view === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${styles.modeTab} ${active ? styles.modeTabActive : ''}`}
                    onClick={() => setView(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {adminUser ? (
          <div className={styles.workspaceStack}>
            {showTasks && (
              <section className={styles.layerSection} aria-label="Tasks and quests management">
                <div className={styles.layerHeader}>
                  <div className={styles.layerMeta}>
                    <div className={styles.layerKicker}>
                      <span className={styles.layerIndex}>01</span>
                      <span>QUESTS &amp; TASKS</span>
                    </div>
                    <h2 className={styles.layerTitle}>Task Studio &amp; Live Board</h2>
                    <p className={styles.layerDesc}>
                      Draft tasks manually or with Gemini AI, then manage active quests in the live database.
                    </p>
                  </div>
                </div>

                <div className={styles.dashboardGrid}>
                  <TaskInserter draftTask={draftTask} onTaskCreated={bumpTasks} />
                  <div className={styles.stickyPanel}>
                    <AiTaskAssistant onPopulateDraft={handlePopulateDraft} />
                  </div>
                </div>

                <LiveTasksPanel refreshToken={taskRefreshToken} onAuthExpired={handleAuthExpired} />
              </section>
            )}

            {showProfiles && (
              <section className={styles.layerSection} aria-label="Profiles management">
                <div className={styles.layerHeader}>
                  <div className={styles.layerMeta}>
                    <div className={`${styles.layerKicker} ${styles.layerKickerAlt}`}>
                      <span className={`${styles.layerIndex} ${styles.layerIndexAlt}`}>02</span>
                      <span>ACCOUNTS &amp; ARCHETYPES</span>
                    </div>
                    <h2 className={styles.layerTitle}>Profile Provisioning &amp; Roster</h2>
                    <p className={styles.layerDesc}>
                      Create festival-goer, staff, or admin accounts with custom XP, coins, hype, and archetypes.
                    </p>
                  </div>
                </div>

                <div className={styles.insertersGrid}>
                  <ProfileInserter onProfileCreated={bumpProfiles} />
                  <div className={styles.stickyPanel}>
                    <LiveProfilesPanel
                      refreshToken={profileRefreshToken}
                      currentAdminId={adminUser.id}
                      onAuthExpired={handleAuthExpired}
                    />
                  </div>
                </div>
              </section>
            )}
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
