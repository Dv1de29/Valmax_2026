package com.example.backend.task;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.task.dto.QrTaskCodeResponse;

/**
 * Dev-only: every QR task with its code, for the app's Developer menu → Task QR codes, so any signed-in
 * tester can show a QR and scan it. Exists only with {@code app.dev-seed.enabled=true} (local dev); in
 * production the path doesn't exist, since the codes would let anyone complete every task from home.
 */
@RestController
@RequestMapping("/api/dev/tasks/qr")
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
public class DevQrCodeController {

    private final QrTaskService qrTaskService;

    public DevQrCodeController(QrTaskService qrTaskService) {
        this.qrTaskService = qrTaskService;
    }

    /** {@code GET /api/dev/tasks/qr/codes}: every QR task with its code (any signed-in user). */
    @GetMapping("/codes")
    public List<QrTaskCodeResponse> codes() {
        return qrTaskService.listAllCodes();
    }
}
