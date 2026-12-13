package com.example.backend.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code POST /api/tasks/qr/complete}: the token read from the task's QR code. */
public record CompleteQrTaskRequest(
        @NotBlank(message = "Scan the task's QR code.") @Size(max = 64, message = "That isn't a task code.") String token) {
}
