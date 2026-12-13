package com.example.backend.task;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.task.dto.PopBattleVariantRequest;
import com.example.backend.task.dto.PopBattleVariantResponse;

import jakarta.validation.Valid;

/** Pop-battle variants: players list them; organization members create and edit their organization's. */
@RestController
@RequestMapping("/api/tasks/pop-battles")
public class PopBattleTaskController {

    private final PopBattleTaskService variantService;

    public PopBattleTaskController(PopBattleTaskService variantService) {
        this.variantService = variantService;
    }

    /** {@code GET /api/tasks/pop-battles}: variants I can host now. */
    @GetMapping
    public List<PopBattleVariantResponse> available() {
        return variantService.listAvailable();
    }

    /** {@code POST /api/tasks/pop-battles}: organization members add a variant (201). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PopBattleVariantResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PopBattleVariantRequest request) {
        return variantService.create(CurrentUser.id(jwt), request);
    }

    /** {@code PUT /api/tasks/pop-battles/{id}}: edit (or turn off with {@code active: false}) one of my organization's. */
    @PutMapping("/{taskId}")
    public PopBattleVariantResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID taskId,
            @Valid @RequestBody PopBattleVariantRequest request) {
        return variantService.update(CurrentUser.id(jwt), taskId, request);
    }
}
