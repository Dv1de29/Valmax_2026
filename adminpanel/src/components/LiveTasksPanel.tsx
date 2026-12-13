'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { TaskRecord } from '@/types/task';
import styles from './LiveTasksPanel.module.css';

interface LiveTasksPanelProps {
  refreshToken: number;
}

export function LiveTasksPanel({ refreshToken }: LiveTasksPanelProps) {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/tasks', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load tasks.');
      } else {
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      }
    } catch {
      setError('Network error while loading tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks, refreshToken]);

  const toggleActive = async (task: TaskRecord) => {
    setBusyId(task.id);
    setError(null);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(task.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !task.active }),
      });
      if (res.ok) {
        await loadTasks();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to update task.');
      }
    } catch {
      setError('Network error while updating task.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteTask = async (task: TaskRecord) => {
    setBusyId(task.id);
    setError(null);
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(task.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== task.id));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to delete task.');
      }
    } catch {
      setError('Network error while deleting task.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <div className={styles.kicker}>SPRING BOOT DATABASE</div>
          <h2 className={styles.title}>Live Tasks ({tasks.length})</h2>
        </div>
        <button type="button" className={styles.refreshBtn} onClick={() => void loadTasks()} disabled={loading}>
          {loading ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      {loading && tasks.length === 0 ? (
        <div className={styles.empty}>Loading tasks from backend...</div>
      ) : tasks.length === 0 ? (
        <div className={styles.empty}>No tasks in the database yet. Insert one or ask the AI Assistant.</div>
      ) : (
        <div className={styles.list}>
          {tasks.map((task) => {
            const busy = busyId === task.id;
            return (
              <div key={task.id} className={`${styles.row} ${!task.active ? styles.rowInactive : ''}`}>
                <div className={styles.rowTop}>
                  <span className={styles.typePill}>{task.type}</span>
                  <span className={styles.pointsPill}>+{task.points} XP</span>
                </div>
                <div className={styles.taskTitle}>{task.title}</div>
                {task.description && <div className={styles.taskDesc}>{task.description}</div>}
                <div className={styles.rowFooter}>
                  <span className={styles.meta}>
                    {task.minParticipants === task.maxParticipants
                      ? `${task.minParticipants}p`
                      : `${task.minParticipants}-${task.maxParticipants}p`}{' '}
                    · {task.active ? 'Active' : 'Inactive'}
                  </span>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={busy}
                      onClick={() => void toggleActive(task)}
                    >
                      {task.active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      disabled={busy}
                      onClick={() => void deleteTask(task)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

