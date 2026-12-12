package com.example.backend.task;

/**
 * The kinds of task; each value matches one {@link Task} subclass, whose
 * {@code @DiscriminatorValue} is the value's name (stored in {@code tasks.type}).
 *
 * <p>To add a kind (e.g. {@code QR_CODE}, {@code CHECK_IN}, {@code PHOTO}, {@code QUIZ}):
 * add the value here and create its subclass like {@link GenericTask}.
 */
public enum TaskType {
    /** {@link GenericTask}: no special completion rule. */
    GENERIC
}
