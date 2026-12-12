'use client';

import React from 'react';
import type { AdminUser } from '@/lib/adminSession';
import styles from './TopHeader.module.css';

interface TopHeaderProps {
  statusLabel?: string;
  adminUser?: AdminUser | null;
  onLogout?: () => void;
}

export function TopHeader({ statusLabel = 'Stage Ops Live', adminUser, onLogout }: TopHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brandRow}>
          <span className={styles.eqBars} aria-hidden="true">
            <span className={styles.eqBar} />
            <span className={styles.eqBar} />
            <span className={styles.eqBar} />
          </span>
          <span className={styles.brandTitle}>BP!F VI Admin</span>
          <span className={styles.editionPill}>FESTIVAL OPS</span>
        </div>

        <div className={styles.rightGroup}>
          <div className={styles.statusBadge}>
            <span className={styles.statusDot} />
            <span className={styles.statusText}>
              {adminUser ? `${adminUser.displayName} · ADMIN` : statusLabel}
            </span>
          </div>

          {adminUser && onLogout && (
            <button type="button" className={styles.logoutBtn} onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
