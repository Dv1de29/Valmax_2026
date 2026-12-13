'use client';

import React, { useState } from 'react';
import type { TaskDraft } from '@/types/task';
import styles from './AiTaskAssistant.module.css';

interface ExecutedToolTrace {
  name: string;
  ok: boolean;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  toolCalls?: ExecutedToolTrace[];
}

interface AiTaskAssistantProps {
  onPopulateDraft: (draft: TaskDraft) => void;
}

const QUICK_PROMPTS = [
  'Draft a Snapshot Challenge at Mainstage worth 200 points',
  'Draft a group Crew Task for 2-5 friends worth 300 points',
  'List all current tasks',
];

export function AiTaskAssistant({ onPopulateDraft }: AiTaskAssistantProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Describe a festival task and I will populate the Task Inserter fields for you to review and save manually. I can also list existing tasks via MCP.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const nextTurns: ChatTurn[] = [...turns, { role: 'user', text: trimmed }];
    setTurns(nextTurns);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextTurns.map((t) => ({ role: t.role, text: t.text })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Assistant request failed.');
      } else {
        setTurns((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: String(data.reply || 'Done.'),
            toolCalls: Array.isArray(data.toolCalls) ? data.toolCalls : [],
          },
        ]);
        if (data.draftTask) {
          onPopulateDraft(data.draftTask as TaskDraft);
        }
      }
    } catch {
      setError('Network error while contacting the AI assistant.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <div className={styles.mcpBadge}>MCP FORM COPILOT · REVIEW BEFORE SAVE</div>
          <h2 className={styles.title}>AI Task Assistant</h2>
          <p className={styles.subtitle}>Populates the Task Inserter fields for your review — never auto-saves.</p>
        </div>
        <button
          type="button"
          className={styles.clearBtn}
          onClick={() => {
            setError(null);
            setTurns([
              {
                role: 'assistant',
                text: 'Chat cleared. Describe the next task you want me to draft into the form.',
              },
            ]);
          }}
          disabled={sending}
        >
          Clear
        </button>
      </div>

      <div className={styles.quickRow}>
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            className={styles.quickChip}
            disabled={sending}
            onClick={() => void sendPrompt(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <div className={styles.feed}>
        {turns.map((turn, idx) => (
          <div
            key={idx}
            className={`${styles.bubble} ${turn.role === 'user' ? styles.userBubble : styles.assistantBubble}`}
          >
            {turn.toolCalls && turn.toolCalls.length > 0 && (
              <div className={styles.toolBadgeRow}>
                {turn.toolCalls.map((tc, tIdx) => (
                  <span
                    key={tIdx}
                    className={`${styles.toolBadge} ${tc.ok ? styles.toolBadgeOk : styles.toolBadgeErr}`}
                  >
                    {tc.ok ? '✓' : '×'} {tc.name}
                  </span>
                ))}
              </div>
            )}
            <div className={styles.bubbleText}>{turn.text}</div>
          </div>
        ))}
        {sending && <div className={styles.thinkingRow}>Drafting task fields...</div>}
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <span>×</span>
          <span>{error}</span>
        </div>
      )}

      <form className={styles.inputRow} onSubmit={handleSubmit}>
        <input
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Draft a Treasure Hunt task near the neon arch for 150 XP..."
          disabled={sending}
        />
        <button type="submit" className={styles.sendBtn} disabled={sending || !input.trim()}>
          Draft
        </button>
      </form>
    </section>
  );
}
