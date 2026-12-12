package com.example.backend.task;

public enum TaskSessionStatus {
    /** Created; waiting for invited friends to join. */
    OPEN,
    IN_PROGRESS,
    /** Done; every JOINED member earns the task's points. */
    COMPLETED,
    ABANDONED
}
