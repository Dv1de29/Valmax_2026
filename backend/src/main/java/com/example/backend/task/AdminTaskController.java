package com.example.backend.task;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.task.dto.CreateTaskRequest;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.task.dto.UpdateTaskRequest;

import jakarta.validation.Valid;

/**
 * Admin task CRUD endpoints, separated from {@link TaskController} so player endpoints
 * (e.g. {@code POST /api/tasks/qr/complete}) stay untouched.
 */
@RestController
@RequestMapping("/api/tasks")
public class AdminTaskController {

    private final AdminTaskService taskService;

    public AdminTaskController(AdminTaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<TaskResponse> listTasks(
            Authentication authentication,
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        boolean admin = isAdmin(authentication);
        return taskService.listTasks(includeInactive && admin, admin);
    }

    @GetMapping("/{taskId}")
    public TaskResponse getTask(Authentication authentication, @PathVariable UUID taskId) {
        return taskService.getTask(taskId, isAdmin(authentication));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse createTask(
            Authentication authentication,
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateTaskRequest request) {
        requireAdmin(authentication);
        return taskService.createTask(CurrentUser.id(jwt), request);
    }

    @PatchMapping("/{taskId}")
    public TaskResponse updateTask(
            Authentication authentication,
            @PathVariable UUID taskId,
            @Valid @RequestBody UpdateTaskRequest request) {
        requireAdmin(authentication);
        return taskService.updateTask(taskId, request);
    }

    @DeleteMapping("/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(Authentication authentication, @PathVariable UUID taskId) {
        requireAdmin(authentication);
        taskService.deleteTask(taskId);
    }

    private static boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }

    private static void requireAdmin(Authentication authentication) {
        if (!isAdmin(authentication)) {
            throw new AccessDeniedException("Only ADMIN accounts can modify tasks.");
        }
    }
}
