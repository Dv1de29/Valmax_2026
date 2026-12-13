package com.example.backend.user;

import java.util.List;
import java.util.UUID;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.user.dto.PlayerProgressResponse;
import com.example.backend.user.dto.ProfileTypeResponse;
import com.example.backend.user.dto.SyncProfileTypeRequest;
import com.example.backend.user.dto.UserProfileResponse;
import com.example.backend.user.dto.UserResponse;
import com.example.backend.user.dto.UserSearchResultResponse;

import jakarta.validation.Valid;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final PlayerProgressService progressService;
    private final ProfileArchetypeService archetypeService;

    public UserController(
            UserService userService,
            PlayerProgressService progressService,
            ProfileArchetypeService archetypeService) {
        this.userService = userService;
        this.progressService = progressService;
        this.archetypeService = archetypeService;
    }

    /** The signed-in user's profile. */
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return userService.getProfile(CurrentUser.id(jwt));
    }

    /** {@code GET /api/users/me/progress}: XP, level, wristband, coins, hype, festival day and profileType. */
    @GetMapping("/me/progress")
    public PlayerProgressResponse progress(@AuthenticationPrincipal Jwt jwt) {
        return progressService.getProgress(CurrentUser.id(jwt));
    }

    /** {@code GET /api/users/profile/{userId}}: a player's profile page (level, XP, coins, archetype); 404 if unknown. */
    @GetMapping("/profile/{userId}")
    public UserProfileResponse profile(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID userId) {
        return progressService.getProfile(CurrentUser.id(jwt), userId);
    }

    /** {@code POST /api/users/me/profile-type}: recomputes and persists the user's dynamic festival archetype. */
    @PostMapping("/me/profile-type")
    public ProfileTypeResponse syncProfileType(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody(required = false) SyncProfileTypeRequest request) {
        Double discoveryPercent = request != null ? request.discoveryPercent() : null;
        return new ProfileTypeResponse(archetypeService.syncForUser(CurrentUser.id(jwt), discoveryPercent));
    }

    /**
     * {@code GET /api/users/search?query=al&limit=20}: other users whose username or name
     * contains {@code query}, at most {@code limit} (1-50, default 20), with my relationship to each.
     */
    @GetMapping("/search")
    public List<UserSearchResultResponse> search(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "") @Size(max = 50, message = "Search text is too long.") String query,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "Limit must be at least 1.")
                    @Max(value = 50, message = "Limit can be at most 50.") int limit) {
        return userService.search(CurrentUser.id(jwt), query, limit);
    }

    /** Replaces the profile photo. Multipart form with one part named {@code file}. */
    @PutMapping(path = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponse updateAvatar(@AuthenticationPrincipal Jwt jwt, @RequestPart("file") MultipartFile file) {
        return userService.updateAvatar(CurrentUser.id(jwt), file);
    }

    @DeleteMapping("/me/avatar")
    public UserResponse removeAvatar(@AuthenticationPrincipal Jwt jwt) {
        return userService.removeAvatar(CurrentUser.id(jwt));
    }
}
