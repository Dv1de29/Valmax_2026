package com.example.backend.quest.dto;

/** Why a {@link QuestStatus#LOCKED} quest can't be done now. */
public enum QuestLockReason {
    /** It opens at {@code startsAt}. */
    UPCOMING,
    /** Today's pop battles are used up; more tomorrow. */
    DAILY_LIMIT
}
