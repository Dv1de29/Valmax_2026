'use client';

import React, { useState } from 'react';
import type { AdminUser } from '@/lib/adminSession';
import styles from './AdminLoginPanel.module.css';

interface AdminLoginPanelProps {
  onAuthenticated: (user: AdminUser) => void;
}

export function AdminLoginPanel({ onAuthenticated }: AdminLoginPanelProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
      } else if (data.user?.role === 'ADMIN') {
        onAuthenticated(data.user as AdminUser);
      } else {
        setError('Access denied. Only accounts with the ADMIN role can sign in.');
      }
    } catch {
      setError('Network error while contacting the login endpoint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <div className={styles.roleBadge}>ADMIN ACCESS ONLY</div>
          <h2 className={styles.title}>Admin Sign In</h2>
          <p className={styles.subtitle}>
            Authenticate with a BP!F VI staff account holding the <code>ADMIN</code> role to unlock the Task Inserter.
          </p>
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="adminEmail">
            Admin Email
          </label>
          <input
            id="adminEmail"
            type="email"
            autoComplete="email"
            className={styles.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@valmax.dev"
            required
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="adminPassword">
            Password
          </label>
          <input
            id="adminPassword"
            type="password"
            autoComplete="current-password"
            className={styles.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        {error && (
          <div className={styles.errorBox} role="alert">
            <span>×</span>
            <span>{error}</span>
          </div>
        )}

        <div className={styles.actions}>
          <span className={styles.notice}>Standard festival user accounts are blocked from this console.</span>
          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            <span>{submitting ? 'Verifying...' : 'Sign In as Admin'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </section>
  );
}
