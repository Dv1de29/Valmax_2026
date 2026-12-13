package com.example.backend.task;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.task.dto.PopBattleVariantRequest;
import com.example.backend.task.dto.PopBattleVariantResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * Pop-battle variants: players list the ones they can host; organization members create and edit their
 * organization's (no admin screen yet: the API and the dev seed). Battles copy a variant's settings when
 * hosted, so edits never change a battle in progress.
 */
@Service
public class PopBattleTaskService {

    private final PopBattleTaskRepository variants;
    private final UserRepository users;
    private final FestivalClock clock;

    public PopBattleTaskService(PopBattleTaskRepository variants, UserRepository users, FestivalClock clock) {
        this.variants = variants;
        this.users = users;
        this.clock = clock;
    }

    /** Variants a player can host now. */
    @Transactional(readOnly = true)
    public List<PopBattleVariantResponse> listAvailable() {
        Instant now = clock.now();
        return variants.findByActiveTrueOrderByTitleAsc().stream()
                .filter(variant -> variant.isAvailableAt(now))
                // Secret ones are found, not listed (the quest board only hints at them).
                .filter(variant -> !variant.isSecret())
                .map(PopBattleVariantResponse::from)
                .toList();
    }

    /** A new variant for my organization. 403 {@code not_in_organization} for anyone not in one. */
    @Transactional
    public PopBattleVariantResponse create(UUID userId, PopBattleVariantRequest request) {
        User me = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        if (me.getOrganization() == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_in_organization",
                    "Only organization members can create battles.");
        }
        PopBattleTask variant = new PopBattleTask(request.title().trim(), request.points(), me.getOrganization(),
                request.targetTaps(), request.durationSeconds());
        apply(variant, request);
        return PopBattleVariantResponse.from(variants.save(variant));
    }

    /** Edits one of my organization's variants. 404 unknown, 403 {@code not_task_staff} for other organizations. */
    @Transactional
    public PopBattleVariantResponse update(UUID userId, UUID taskId, PopBattleVariantRequest request) {
        PopBattleTask variant = variants.findById(taskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "task_not_found", "This battle doesn't exist."));
        User me = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        if (!me.isMemberOf(variant.getOrganization())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_task_staff",
                    "Only " + variant.getOrganization().getName() + " members can edit this battle.");
        }
        variant.setTitle(request.title().trim());
        variant.setPoints(request.points());
        variant.setTargetTaps(request.targetTaps());
        variant.setDurationSeconds(request.durationSeconds());
        apply(variant, request);
        return PopBattleVariantResponse.from(variant);
    }

    private static void apply(PopBattleTask variant, PopBattleVariantRequest request) {
        variant.setDescription(request.description() == null || request.description().isBlank()
                ? null : request.description().trim());
        if (request.active() != null) {
            variant.setActive(request.active());
        }
    }
}
