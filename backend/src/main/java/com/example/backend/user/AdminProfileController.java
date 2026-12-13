package com.example.backend.user;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.user.dto.AdminProfileResponse;
import com.example.backend.user.dto.CreateProfileRequest;

import jakarta.validation.Valid;

/**
 * Admin endpoints for creating, listing, and deleting festival user profiles
 * ({@code /api/admin/profiles}, restricted to {@code ROLE_ADMIN} in {@code SecurityConfig}).
 */
@RestController
@RequestMapping("/api/admin/profiles")
public class AdminProfileController {

    private final AdminProfileService profileService;

    public AdminProfileController(AdminProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public List<AdminProfileResponse> listProfiles() {
        return profileService.listProfiles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminProfileResponse createProfile(@Valid @RequestBody CreateProfileRequest request) {
        return profileService.createProfile(request);
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProfile(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID userId) {
        profileService.deleteProfile(CurrentUser.id(jwt), userId);
    }
}
