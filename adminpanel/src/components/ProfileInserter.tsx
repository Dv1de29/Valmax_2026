"use client";

import React, { useState } from "react";
import {
  computeLevelAndWristband,
  MAX_HYPE,
  PROFILE_ARCHETYPE_LABELS,
  PROFILE_ARCHETYPES,
  PROFILE_ROLE_LABELS,
  PROFILE_ROLES,
  STARTING_COINS,
  XP_PER_LEVEL,
  type ProfileArchetype,
  type ProfileRole,
} from "@/types/profile";
import styles from "./TaskInserter.module.css";

interface ProfileFormState {
  displayName: string;
  username: string;
  email: string;
  password: string;
  avatarUrl: string;
  role: ProfileRole;
  organizationName: string;
  sponsorOrganization: boolean;
  /** "" = auto-compute on backend from stats. */
  profileType: ProfileArchetype | "";
  xp: string;
  coins: string;
  hypeLevel: number;
}

interface FeedbackMessage {
  type: "success" | "error";
  text: string;
}

const INITIAL_FORM: ProfileFormState = {
  displayName: "",
  username: "",
  email: "",
  password: "",
  avatarUrl: "",
  role: "USER",
  organizationName: "",
  sponsorOrganization: false,
  profileType: "",
  xp: "0",
  coins: String(STARTING_COINS),
  hypeLevel: 0,
};

const HYPE_STEPS = Array.from({ length: MAX_HYPE + 1 }, (_, i) => i);
const USERNAME_REGEX = /^[A-Za-z0-9._]{3,30}$/;

export interface ProfileInserterProps {
  onProfileCreated?: () => void;
}

export function ProfileInserter({ onProfileCreated }: ProfileInserterProps = {}) {
  const [form, setForm] = useState<ProfileFormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const updateField = <K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setFeedback(null);
  };

  const parsedXp = Number(form.xp);
  const { level: previewLevel, wristband: previewWristband } =
    computeLevelAndWristband(Number.isFinite(parsedXp) ? parsedXp : 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanUsername = form.username.trim().replace(/^@/, "");
    if (!USERNAME_REGEX.test(cleanUsername)) {
      setFeedback({
        type: "error",
        text: "Username must be 3-30 letters, digits, dots, or underscores.",
      });
      return;
    }

    if (form.password.length < 8 || form.password.length > 72) {
      setFeedback({
        type: "error",
        text: "Password must be between 8 and 72 characters.",
      });
      return;
    }

    if (form.role === "ORGANIZATION_MEMBER" && !form.organizationName.trim()) {
      setFeedback({
        type: "error",
        text: "Organization name is required when role is Org / Staff.",
      });
      return;
    }

    const xp = Number(form.xp);
    if (!Number.isInteger(xp) || xp < 0) {
      setFeedback({
        type: "error",
        text: "XP must be a whole number (0 or greater).",
      });
      return;
    }

    const coins = Number(form.coins);
    if (!Number.isInteger(coins) || coins < 0) {
      setFeedback({
        type: "error",
        text: "Coins must be a whole number (0 or greater).",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.displayName.trim(),
          username: cleanUsername,
          email: form.email.trim(),
          password: form.password,
          avatarUrl: form.avatarUrl.trim() || null,
          role: form.role,
          organizationName: form.organizationName.trim() || null,
          sponsorOrganization: form.sponsorOrganization,
          profileType: form.profileType || null,
          xp,
          coins,
          hypeLevel: form.hypeLevel,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to insert profile.",
        });
      } else {
        const created = data.profile;
        setFeedback({
          type: "success",
          text: `Inserted profile "${created.displayName}" (@${created.username}, ${PROFILE_ARCHETYPE_LABELS[created.profileType as ProfileArchetype] ?? created.profileType}) — ID ${created.id}.`,
        });
        setForm(INITIAL_FORM);
        onProfileCreated?.();
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while inserting profile.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>Profile Inserter</h2>
          <p className={styles.sectionSub}>
            Insert a row into <code>users</code> with identity, role &amp; festival progression.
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
            <label className={styles.label} htmlFor="profileDisplayName">
              Display Name
            </label>
            <input
              id="profileDisplayName"
              className={styles.input}
              value={form.displayName}
              onChange={(e) => updateField("displayName", e.target.value)}
              placeholder="e.g. Alex Rivera"
              maxLength={60}
              required
            />
            <span className={styles.helperText}>
              {form.displayName.length}/60 characters
            </span>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="profileUsername">
              Username (@handle)
            </label>
            <input
              id="profileUsername"
              className={styles.input}
              value={form.username}
              onChange={(e) => updateField("username", e.target.value)}
              placeholder="e.g. alex.nibiru"
              maxLength={30}
              required
            />
            <span className={styles.helperText}>
              3–30 letters, digits, dots, or underscores.
            </span>
          </div>
        </div>

        <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="profileEmail">
              Email
            </label>
            <input
              id="profileEmail"
              type="email"
              className={styles.input}
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="e.g. alex@valmax.ro"
              maxLength={254}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="profilePassword">
              Password
            </label>
            <input
              id="profilePassword"
              type="password"
              className={styles.input}
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              placeholder="Min. 8 characters"
              minLength={8}
              maxLength={72}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="profileAvatarUrl">
            Avatar URL (Optional)
          </label>
          <input
            id="profileAvatarUrl"
            className={styles.input}
            value={form.avatarUrl}
            onChange={(e) => updateField("avatarUrl", e.target.value)}
            placeholder="e.g. https://... or /api/files/avatars/photo.jpg"
            maxLength={500}
          />
          <span className={styles.helperText}>
            Leave blank to show generated initials in the mobile app until a photo is uploaded.
          </span>
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Account Role</span>
          <div
            className={`${styles.segmentRow} ${styles.segmentRowThree}`}
            role="radiogroup"
            aria-label="Account role"
          >
            {PROFILE_ROLES.map((role) => {
              const selected = form.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`${styles.segmentBtn} ${selected ? styles.segmentBtnActive : ""}`}
                  onClick={() => updateField("role", role)}
                >
                  {PROFILE_ROLE_LABELS[role]}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="profileOrganization">
            Organization {form.role === "ORGANIZATION_MEMBER" ? "(Required)" : "(Optional)"}
          </label>
          <input
            id="profileOrganization"
            className={styles.input}
            value={form.organizationName}
            onChange={(e) => updateField("organizationName", e.target.value)}
            placeholder="e.g. Valmax Crew or Nova Fizz"
            maxLength={80}
            required={form.role === "ORGANIZATION_MEMBER"}
          />
          <span className={styles.helperText}>
            Links to an existing organization by name or creates it automatically.
          </span>
        </div>

        {form.organizationName.trim().length > 0 && (
          <label className={styles.checkboxRow} htmlFor="profileSponsorOrg">
            <input
              id="profileSponsorOrg"
              type="checkbox"
              className={styles.checkbox}
              checked={form.sponsorOrganization}
              onChange={(e) => updateField("sponsorOrganization", e.target.checked)}
            />
            <div>
              <div className={styles.checkboxLabel}>Sponsor organization</div>
              <div className={styles.helperText}>
                Marks a newly created organization as a brand sponsor (&quot;Presented by …&quot;).
              </div>
            </div>
          </label>
        )}

        <fieldset className={styles.questBoard}>
          <legend className={styles.label}>Festival progression &amp; archetype</legend>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="profileArchetype">
              Profile Archetype
            </label>
            <select
              id="profileArchetype"
              className={styles.select}
              value={form.profileType}
              onChange={(e) =>
                updateField("profileType", e.target.value as ProfileArchetype | "")
              }
            >
              <option value="">Auto (calculate from XP, coins &amp; hype)</option>
              {PROFILE_ARCHETYPES.map((arch) => (
                <option key={arch} value={arch}>
                  {PROFILE_ARCHETYPE_LABELS[arch]} ({arch})
                </option>
              ))}
            </select>
          </div>

          <div className={`${styles.fieldGrid} ${styles.fieldGridTwo}`}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="profileXp">
                Initial XP
              </label>
              <input
                id="profileXp"
                type="number"
                min={0}
                step={50}
                className={styles.input}
                value={form.xp}
                onChange={(e) => updateField("xp", e.target.value)}
                required
              />
              <span className={styles.helperText}>
                Level {previewLevel} · {previewWristband} wristband ({XP_PER_LEVEL} XP / level)
              </span>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="profileCoins">
                Coins
              </label>
              <input
                id="profileCoins"
                type="number"
                min={0}
                step={50}
                className={styles.input}
                value={form.coins}
                onChange={(e) => updateField("coins", e.target.value)}
                required
              />
              <span className={styles.helperText}>
                Default starter balance is {STARTING_COINS.toLocaleString("en-US")} coins.
              </span>
            </div>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Hype Level (0 – {MAX_HYPE} stars)</span>
            <div
              className={`${styles.segmentRow} ${styles.segmentRowSix}`}
              role="radiogroup"
              aria-label="Hype level"
            >
              {HYPE_STEPS.map((step) => {
                const selected = form.hypeLevel === step;
                return (
                  <button
                    key={step}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`${styles.segmentBtn} ${selected ? styles.segmentBtnActive : ""}`}
                    onClick={() => updateField("hypeLevel", step)}
                  >
                    {step}★
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>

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
            <span>{submitting ? "Inserting..." : "Insert Profile"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>
    </section>
  );
}
