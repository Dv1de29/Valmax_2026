'use client';

import React, { useState } from 'react';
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
  onTasksMutated: () => void;
}

const QUICK_PROMPTS = [
  'List all current tasks',
  'Create a Snapshot Challenges task "Mainstage Crowd Selfie" worth 200 points',
  'Create 2 Treasure Hunt tasks worth 150 points each',
];

export function AiTaskAssistant({ onTasksMutated }: AiTaskAssistantProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Connected to BP!F VI MCP tools (list_tasks, get_task, create_task, update_task, delete_task). Tell me what tasks to create, update, toggle, or delete.',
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
        if (data.mutated) {
          onTasksMutated();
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
          <div className={styles.mcpBadge}>MCP AI COPILOT</div>
          <h2 className={styles.title}>AI Task Assistant</h2>
          <p className={styles.subtitle}>Manage festival tasks in natural language via MCP tool calls.</p>
        </div>
        <button
          type="button"
          className={styles.clearBtn}
          onClick={() => {
            setError(null);
            setTurns([
              {
                role: 'assistant',
                text: 'Chat cleared. Ready for your next task instruction.',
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
        {sending && <div className={styles.thinkingRow}>Running MCP tools...</div>}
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
          placeholder="e.g. Raise Mainstage Sunset Photo to 300 points..."
          disabled={sending}
        />
        <button type="submit" className={styles.sendBtn} disabled={sending || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
