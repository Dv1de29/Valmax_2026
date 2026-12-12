package com.example.backend.task;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.task.dto.CompleteQrTaskRequest;
import com.example.backend.task.dto.QrTaskCompletionResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final QrTaskService qrTaskService;

    public TaskController(QrTaskService qrTaskService) {
        this.qrTaskService = qrTaskService;
    }

    /** {@code POST /api/tasks/qr/complete}: I scanned a task's QR code; complete it and give me the XP. */
    @PostMapping("/qr/complete")
    public QrTaskCompletionResponse completeQrTask(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CompleteQrTaskRequest request) {
        return qrTaskService.complete(CurrentUser.id(jwt), request.token());
    }
}
