import React from 'react';
import styles from './TopHeader.module.css';

interface TopHeaderProps {
  statusLabel?: string;
}

export function TopHeader({ statusLabel = 'Stage Ops Live' }: TopHeaderProps) {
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
        <div className={styles.statusBadge}>
          <span className={styles.statusDot} />
          <span className={styles.statusText}>{statusLabel}</span>
        </div>
      </div>
    </header>
  );
}
