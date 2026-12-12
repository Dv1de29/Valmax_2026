package com.example.backend.task.dto;

import java.util.UUID;

import com.example.backend.map.dto.TaskLocationResponse;
import com.example.backend.task.QrCodeTask;

/**
 * A QR task with what to put in its QR code. The token completes the task, so this is only sent by
 * the dev-only codes list.
 *
 * @param organizationName who runs the task
 * @param link             what the QR code holds: {@code valmax://tasks/qr/<qrToken>}
 * @param location         where the QR hangs on the map, or {@code null}
 */
public record QrTaskCodeResponse(
        UUID taskId, String title, int points, boolean active, String organizationName, String qrToken, String link,
        TaskLocationResponse location) {

    /** Opens the app's QR task screen; also accepted by the in-app scanner. */
    public static final String LINK_PREFIX = "valmax://tasks/qr/";

    public static QrTaskCodeResponse from(QrCodeTask task) {
        return new QrTaskCodeResponse(task.getId(), task.getTitle(), task.getPoints(), task.isActive(),
                task.getOrganization().getName(), task.getQrToken(), LINK_PREFIX + task.getQrToken(),
                TaskLocationResponse.of(task.getLocation()));
    }
}
