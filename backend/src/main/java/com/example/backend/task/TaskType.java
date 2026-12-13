package com.example.backend.task;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * The kinds of task; each value matches one {@link Task} subclass, whose
 * {@code @DiscriminatorValue} is {@link #getValue()} (stored in {@code tasks.type}).
 */
public enum TaskType {
    TREASURE_HUNT("Treasure Hunt"),
    SNAPSHOT_CHALLENGES("Snapshot Challenges"),
    SKILL_TRIALS("Skill Trials"),
    CREW_TASKS("Crew Tasks"),
    UGC_CONTENT("UGC Content"),
    /** Done by scanning the task's QR code ({@link QrCodeTask}). */
    QR_CODE("QR Code"),
    /** Done in person; a staff member of its organization scans the player's QR to confirm it ({@link ActivityTask}). */
    ACTIVITY("Activity"),
    /** Two players met in person tap a bubble as fast as they can ({@link PopBattleTask}; battles in {@code battle/}). */
    POP_BATTLE("Pop Battle"),
    /** A "digits in noise" test on the phone before and after a loud show ({@link HearingCheckTask}; flow in {@code hearing/}). */
    HEARING_CHECK("Hearing Check");

    private final String value;

    TaskType(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static TaskType fromValue(String raw) {
        if (raw == null) {
            throw new IllegalArgumentException("Task type is required.");
        }
        String trimmed = raw.trim();
        for (TaskType type : values()) {
            if (type.value.equalsIgnoreCase(trimmed) || type.name().equalsIgnoreCase(trimmed)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown task type: " + raw);
    }
}
