package com.example.backend.hearing.dto;

/** Why neither test can be taken right now; the response's {@code nextOpensAt} says until when. */
public enum HearingWaitReason {
    /** The "before" test is done; the "after" one opens tomorrow at 06:00. */
    WAIT_FOR_AFTER,
    /** It's the morning window, but 3 hours haven't passed since the "before" test. */
    COOLDOWN,
    /** The "before" test (12:00-18:00) wasn't taken, so there's no "after" one this cycle. */
    MISSED_BEFORE,
    /** Both tests are done this cycle; the next one starts at 12:00. */
    DONE_TODAY
}
