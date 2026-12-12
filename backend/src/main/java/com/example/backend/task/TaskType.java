package com.example.backend.task;

/**
 * How a task gets completed. Only {@code GENERIC} exists until completion rules are designed.
 *
 * <p>To add a method (e.g. {@code QR_CODE}, {@code CHECK_IN}, {@code PHOTO}, {@code QUIZ}):
 * add the value here, put its settings in a 1-to-1 table such as
 * {@code task_qr_settings(task_id, secret)}, and verify it in the task service.
 * Don't add per-type columns to {@code tasks}.
 */
public enum TaskType {
    GENERIC
}
