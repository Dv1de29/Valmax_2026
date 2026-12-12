import React from 'react';
import { TopHeader } from '@/components/TopHeader';
import { TaskInserter } from '@/components/TaskInserter';
import styles from './page.module.css';

export default function AdminPanelPage() {
  return (
    <div className={styles.shell}>
      <TopHeader statusLabel="Live · Task Ops" />

      <main className={`container ${styles.main}`}>
        <section className={styles.heroHeader}>
          <div className={styles.festivalBadge}>
            <span className={styles.festivalBadgeDot} aria-hidden="true" />
            <span>BP!F VI · FESTIVAL CONTROL ROOM</span>
          </div>
          <h1 className={styles.heroTitle}>BP!F VI Admin</h1>
          <p className={styles.heroSubtitle}>
            Launch main stage quests and optional side challenges for festivalgoers in real time.
          </p>
        </section>

        <div className={styles.inserterWrap}>
          <TaskInserter />
        </div>
      </main>
    </div>
  );
}
