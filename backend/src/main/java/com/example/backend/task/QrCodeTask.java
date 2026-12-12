package com.example.backend.task;

import java.security.SecureRandom;
import java.util.Base64;

import com.example.backend.organization.Organization;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * A task done by scanning its QR code, which holds {@code valmax://tasks/qr/<qrToken>}. Scanning it
 * (in-app scanner or the phone camera) sends the token to {@code POST /api/tasks/qr/complete}; the
 * server checks it and awards the points. The token is the only secret: it isn't the task id (ids
 * show up in other responses) and can't be guessed (256 random bits). Any player can complete it,
 * once. (Tasks only an organization's members can do will be their own kind of task.)
 */
@Entity
@Table(name = "qr_code_tasks",
        uniqueConstraints = @UniqueConstraint(name = "uk_qr_code_tasks_qr_token", columnNames = "qr_token"))
@DiscriminatorValue("QR Code")
public class QrCodeTask extends Task {

    private static final SecureRandom RANDOM = new SecureRandom();

    /** URL-safe, 43 characters. */
    @Column(nullable = false, length = 64)
    private String qrToken;

    protected QrCodeTask() {
        // for JPA
    }

    /** A new task with a fresh random token. */
    public QrCodeTask(String title, int points, Organization organization) {
        super(title, points, organization);
        this.qrToken = newToken();
    }

    public String getQrToken() {
        return qrToken;
    }

    /** Makes every printed copy of the old QR stop working (e.g. after a photo of it went around). */
    public void rotateQrToken() {
        this.qrToken = newToken();
    }

    @Override
    public TaskType getType() {
        return TaskType.QR_CODE;
    }

    private static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
