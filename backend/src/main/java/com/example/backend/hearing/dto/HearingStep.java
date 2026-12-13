package com.example.backend.hearing.dto;

/** How far I am in a hearing check's current cycle. */
public enum HearingStep {
    /** Neither test done yet. */
    NOT_STARTED,
    /** The "before" test is done; the "after" one is next. */
    BEFORE_DONE,
    /** Both done this cycle: the task is completed until the next cycle (12:00). */
    COMPLETED
}
