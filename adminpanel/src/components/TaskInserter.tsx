"use client";

import React, { useEffect, useState } from "react";
import {
  QUEST_BOARD_TYPES,
  TASK_CATEGORIES,
  TASK_DIFFICULTIES,
  TASK_TYPES,
  type TaskCategory,
  type TaskDifficulty,
  type TaskDraft,
  type TaskType,
} from "@/types/task";
import styles from "./TaskInserter.module.css";

interface TaskFormState {
  type: TaskType;
  category: TaskCategory;
  title: string;
  description: string;
  points: string;
  locationId: string;
  minParticipants: string;
  maxParticipants: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
  featured: boolean;
  secret: boolean;
  /** "" = not rated. */
  difficulty: TaskDifficulty | "";
  estimatedMinutes: string;
  sponsorName: string;
}

const DIFFICULTY_LABELS: Record<TaskDifficulty | "", string> = {
  "": "Not set",
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard",
};

interface FeedbackMessage {
  type: "success" | "error";
  text: string;
}

const INITIAL_FORM: TaskFormState = {
  type: "QR Code",
  category: "main",
  title: "",
  description: "",
  points: "100",
  locationId: "",
  minParticipants: "1",
  maxParticipants: "1",
  startsAt: "",
  endsAt: "",
  active: true,
  featured: false,
  secret: false,
  difficulty: "",
  estimatedMinutes: "",
  sponsorName: "",
};

function toUtcIsoOrNull(localDateTime: string): string | null {
  if (!localDateTime.trim()) return null;
  const parsed = new Date(localDateTime);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function toLocalDateTimeInput(isoValue?: string): string {
  if (!isoValue) return "";
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export interface IncomingTaskDraft {
  version: number;
  data: TaskDraft;
}

interface TaskInserterProps {
  draftTask?: IncomingTaskDraft | null;
  onTaskCreated?: () => void;
}

export function TaskInserter({ draftTask, onTaskCreated }: TaskInserterProps = {}) {
  const [form, setForm] = useState<TaskFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  useEffect(() => {
    if (!draftTask) return;
    const d = draftTask.data;
    setForm({
      type: d.type ?? INITIAL_FORM.type,
      category: d.category ?? INITIAL_FORM.category,
      title: d.title ?? "",
      description: d.description ?? "",
      points: d.points !== undefined ? String(d.points) : INITIAL_FORM.points,
      locationId: d.locationId ?? "",
      minParticipants:
        d.minParticipants !== undefined
          ? String(d.minParticipants)
          : INITIAL_FORM.minParticipants,
      maxParticipants:
        d.maxParticipants !== undefined
          ? String(d.maxParticipants)
          : d.minParticipants !== undefined
            ? String(d.minParticipants)
            : INITIAL_FORM.maxParticipants,
      startsAt: toLocalDateTimeInput(d.startsAt),
      endsAt: toLocalDateTimeInput(d.endsAt),
      active: d.active ?? true,
      featured: d.featured ?? false,
      secret: d.secret ?? false,
      difficulty: d.difficulty ?? "",
      estimatedMinutes: d.estimatedMinutes !== undefined ? String(d.estimatedMinutes) : "",
      sponsorName: d.sponsorName ?? "",
    });
    setFeedback({
      type: "success",
      text: "AI populated the task fields below. Review or edit them, then click Insert Task to save.",
    });
  }, [draftTask]);

  const updateField = <K extends keyof TaskFormState>(
    key: K,
    value: TaskFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const points = Number(form.points);
    const minParticipants = Number(form.minParticipants);
    const maxParticipants = Number(form.maxParticipants);

    if (!Number.isInteger(points) || points < 0) {
      setFeedback({
        type: "error",
        text: "Points must be a whole number (0 or greater).",
      });
      return;
    }

    if (
      !Number.isInteger(minParticipants) ||
      !Number.isInteger(maxParticipants) ||
      minParticipants < 1 ||
      maxParticipants < minParticipants
    ) {
      setFeedback({
        type: "error",
        text: "Participants must satisfy 1 <= min <= max.",
      });
      return;
    }

    const estimatedMinutes = form.estimatedMinutes.trim() ? Number(form.estimatedMinutes) : null;
    if (estimatedMinutes !== null && (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1)) {
      setFeedback({ type: "error", text: "Estimated minutes must be a whole number of at least 1." });
      return;
    }

    const startsAt = toUtcIsoOrNull(form.startsAt);
    const endsAt = toUtcIsoOrNull(form.endsAt);
    if (startsAt && endsAt && endsAt < startsAt) {
      setFeedback({ type: "error", text: "Ends At must be after Starts At." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: form.type,
          category: form.category,
          title: form.title.trim(),
          description: form.description.trim() || null,
          points,
          locationId: form.locationId.trim() || null,
          minParticipants,
          maxParticipants,
          startsAt,
          endsAt,
          active: form.active,
          featured: form.featured,
          secret: form.secret,
          difficulty: form.difficulty || null,
          estimatedMinutes,
          sponsorName: form.sponsorName.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to insert task.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Inserted task "${data.task.title}" (${data.task.type}) — ID ${data.task.id}.`,
        });
        setForm(INITIAL_FORM);
        onTaskCreated?.();
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while inserting task.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Task Inserter</h2>
          <p className={styles.sectionSub}>
            Insert a row into <code>tasks</code> with its selected task type.
          </p>
        </div>
        <button
          type="button"
          className={styles.outlineBtn}
          onClick={handleReset}
          disabled={submitting}
        >
          Reset
        </button>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="taskType">
              Task Type
            </label>
            <select
              id="taskType"
              className={styles.select}
              value={form.type}
              onChange={(e) => updateField("type", e.target.value as TaskType)}
            >
              {TASK_TYPES.map((taskType) => (
                <option key={taskType} value={taskType}>
                  {taskType}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="taskPoints">
              Points
            </label>
            <input
              id="taskPoints"
              type="number"
              min={0}
              step={1}
              className={styles.input}
              value={form.points}
              onChange={(e) => updateField("points", e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Category</span>
          <div
            className={styles.segmentRow}
            role="radiogroup"
            aria-label="Task category"
          >
            {TASK_CATEGORIES.map((category) => {
              const selected = form.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`${styles.segmentBtn} ${selected ? styles.segmentBtnActive : ""}`}
                  onClick={() => updateField("category", category)}
                >
                  {category === "main" ? "Main" : "Optional"}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="taskTitle">
            Title
          </label>
          <input
            id="taskTitle"
            className={styles.input}
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder="e.g. Find the hidden sign"
            maxLength={120}
            required
          />
          <span className={styles.helperText}>
            {form.title.length}/120 characters
          </span>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="taskDescription">
            Description (Optional)
          </label>
          <textarea
            id="taskDescription"
            className={styles.textarea}
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Describe what users need to do at the festival..."
            maxLength={2000}
          />
          <span className={styles.helperText}>
            {form.description.length}/2000 characters
          </span>
        </div>

        <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="minParticipants">
              Min Participants
            </label>
            <input
              id="minParticipants"
              type="number"
              min={1}
              step={1}
              className={styles.input}
              value={form.minParticipants}
              onChange={(e) => updateField("minParticipants", e.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="maxParticipants">
              Max Participants
            </label>
            <input
              id="maxParticipants"
              type="number"
              min={1}
              step={1}
              className={styles.input}
              value={form.maxParticipants}
              onChange={(e) => updateField("maxParticipants", e.target.value)}
              required
            />
          </div>
        </div>
        <span className={styles.helperText}>
          1/1 for a solo task; e.g. 2/5 for a group task done with friends.
        </span>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="locationId">
            Location ID (Optional UUID)
          </label>
          <input
            id="locationId"
            className={styles.input}
            value={form.locationId}
            onChange={(e) => updateField("locationId", e.target.value)}
            placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
          />
          <span className={styles.helperText}>
            References map_locations.id. Leave blank if not tied to a map place.
          </span>
        </div>

        <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="startsAt">
              Starts At (Optional)
            </label>
            <input
              id="startsAt"
              type="datetime-local"
              className={styles.input}
              value={form.startsAt}
              onChange={(e) => updateField("startsAt", e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="endsAt">
              Ends At (Optional)
            </label>
            <input
              id="endsAt"
              type="datetime-local"
              className={styles.input}
              value={form.endsAt}
              onChange={(e) => updateField("endsAt", e.target.value)}
            />
          </div>
        </div>

        <fieldset className={styles.questBoard}>
          <legend className={styles.label}>App quest board</legend>
          {!QUEST_BOARD_TYPES.includes(form.type) && (
            <span className={styles.helperText}>
              Only {QUEST_BOARD_TYPES.join(", ")} tasks appear on the app&apos;s Quests board; these
              fields are saved but players won&apos;t see this task there.
            </span>
          )}

          <div className={styles.field}>
            <span className={styles.label}>Difficulty</span>
            <div className={styles.segmentRow} role="radiogroup" aria-label="Difficulty">
              {(["", ...TASK_DIFFICULTIES] as const).map((difficulty) => {
                const selected = form.difficulty === difficulty;
                return (
                  <button
                    key={difficulty || "none"}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`${styles.segmentBtn} ${selected ? styles.segmentBtnActive : ""}`}
                    onClick={() => updateField("difficulty", difficulty)}
                  >
                    {DIFFICULTY_LABELS[difficulty]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="estimatedMinutes">
                Estimated Minutes (Optional)
              </label>
              <input
                id="estimatedMinutes"
                type="number"
                min={1}
                step={1}
                className={styles.input}
                value={form.estimatedMinutes}
                onChange={(e) => updateField("estimatedMinutes", e.target.value)}
                placeholder="e.g. 15"
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="sponsorName">
                Sponsor (Optional)
              </label>
              <input
                id="sponsorName"
                className={styles.input}
                value={form.sponsorName}
                onChange={(e) => updateField("sponsorName", e.target.value)}
                placeholder="e.g. Nova Fizz"
                maxLength={80}
              />
            </div>
          </div>
          <span className={styles.helperText}>
            A sponsor shows as &quot;Presented by …&quot; and owns the task; a new name creates the sponsor.
          </span>

          <label className={styles.checkboxRow} htmlFor="taskFeatured">
            <input
              id="taskFeatured"
              type="checkbox"
              className={styles.checkbox}
              checked={form.featured}
              onChange={(e) => updateField("featured", e.target.checked)}
            />
            <div>
              <div className={styles.checkboxLabel}>Featured quest</div>
              <div className={styles.helperText}>Shown big at the top of the Quests board.</div>
            </div>
          </label>

          <label className={styles.checkboxRow} htmlFor="taskSecret">
            <input
              id="taskSecret"
              type="checkbox"
              className={styles.checkbox}
              checked={form.secret}
              onChange={(e) => updateField("secret", e.target.checked)}
            />
            <div>
              <div className={styles.checkboxLabel}>Secret quest</div>
              <div className={styles.helperText}>
                Players see only a location hint until they complete it; its title stays hidden.
              </div>
            </div>
          </label>
        </fieldset>

        <label className={styles.checkboxRow} htmlFor="taskActive">
          <input
            id="taskActive"
            type="checkbox"
            className={styles.checkbox}
            checked={form.active}
            onChange={(e) => updateField("active", e.target.checked)}
          />
          <div>
            <div className={styles.checkboxLabel}>Active task</div>
            <div className={styles.helperText}>
              Inactive tasks are stored in the database but hidden from players.
            </div>
          </div>
        </label>

        {feedback && (
          <div
            className={
              feedback.type === "success"
                ? styles.feedbackSuccess
                : styles.feedbackError
            }
          >
            <span>{feedback.type === "success" ? "✓" : "×"}</span>
            <span>{feedback.text}</span>
          </div>
        )}

        <div className={styles.formActions}>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
          >
            <span>{submitting ? "Inserting..." : "Insert Task"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </section>
  );
}
