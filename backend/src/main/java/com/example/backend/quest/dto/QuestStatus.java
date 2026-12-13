package com.example.backend.quest.dto;

/** Where a quest stands for me. */
public enum QuestStatus {
    /** I can do it now. */
    AVAILABLE,
    /** Started and waiting for staff (an activity whose QR I've shown). */
    IN_PROGRESS,
    /** Done; the XP is paid. */
    COMPLETED,
    /** Not yet: it opens later ({@code startsAt}) or today's battles are used up. */
    LOCKED
}
