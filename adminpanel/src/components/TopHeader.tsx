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
          <span className={styles.brandMark} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4.5 6.5L12 19L19.5 6.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="6" r="2" fill="#55DDF5" />
            </svg>
          </span>
          <span className={styles.brandTitle}>Valmax Admin Panel</span>
          <span className={styles.editionPill}>NIBIRU 2026</span>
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
