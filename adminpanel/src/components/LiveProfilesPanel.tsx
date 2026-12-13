'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  PROFILE_ARCHETYPE_LABELS,
  PROFILE_ROLE_LABELS,
  type ProfileRecord,
} from '@/types/profile';
import styles from './LiveTasksPanel.module.css';

interface LiveProfilesPanelProps {
  refreshToken: number;
  currentAdminId?: string;
  onAuthExpired?: () => void;
}

export function LiveProfilesPanel({ refreshToken, currentAdminId, onAuthExpired }: LiveProfilesPanelProps) {
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/profiles', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          onAuthExpired?.();
        }
        setError(data.error || 'Could not load profiles.');
      } else {
        setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      }
    } catch {
      setError('Network error while loading profiles.');
    } finally {
      setLoading(false);
    }
  }, [onAuthExpired]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles, refreshToken]);

  const deleteProfile = async (profile: ProfileRecord) => {
    setBusyId(profile.id);
    setError(null);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(profile.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setProfiles((prev) => prev.filter((p) => p.id !== profile.id));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to delete profile.');
      }
    } catch {
      setError('Network error while deleting profile.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <div className={styles.kicker}>SPRING BOOT DATABASE</div>
          <h2 className={styles.title}>Live Profiles ({profiles.length})</h2>
        </div>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={() => void loadProfiles()}
          disabled={loading}
        >
          {loading ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      {loading && profiles.length === 0 ? (
        <div className={styles.empty}>Loading profiles from backend...</div>
      ) : profiles.length === 0 ? (
        <div className={styles.empty}>No user profiles found yet.</div>
      ) : (
        <div className={styles.list}>
          {profiles.map((profile) => {
            const busy = busyId === profile.id;
            const isSelf = currentAdminId === profile.id;
            const archetypeLabel =
              PROFILE_ARCHETYPE_LABELS[profile.profileType] ?? profile.profileType;

            return (
              <div key={profile.id} className={styles.row}>
                <div className={styles.rowTop}>
                  <span className={styles.typePill}>
                    {PROFILE_ROLE_LABELS[profile.role] ?? profile.role}
                  </span>
                  <span className={styles.pointsPill}>
                    Lvl {profile.level} · {profile.xp.toLocaleString('en-US')} XP
                  </span>
                </div>

                <div className={styles.questBadges}>
                  <span className={styles.questBadge}>{archetypeLabel}</span>
                  <span className={styles.questBadge}>{profile.wristband} wristband</span>
                  <span className={styles.questBadge}>{profile.coins.toLocaleString('en-US')} coins</span>
                  <span className={styles.questBadge}>{profile.hypeLevel}/5★ hype</span>
                  {profile.organizationName && (
                    <span className={styles.questBadge}>
                      {profile.sponsorOrganization ? `Sponsor: ${profile.organizationName}` : profile.organizationName}
                    </span>
                  )}
                </div>

                <div className={styles.taskTitle}>
                  {profile.displayName}{' '}
                  <span style={{ fontWeight: 500, opacity: 0.72 }}>@{profile.username}</span>
                </div>
                <div className={styles.taskDesc}>{profile.email}</div>

                <div className={styles.rowFooter}>
                  <span className={styles.meta}>
                    {isSelf ? 'Active admin session' : `ID ${profile.id.slice(0, 8)}…`}
                  </span>
                  {!isSelf && (
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        disabled={busy}
                        onClick={() => void deleteProfile(profile)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
