package com.example.backend.user;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.BadRequestException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.leaderboard.XpService;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.user.dto.AdminProfileResponse;
import com.example.backend.user.dto.CreateProfileRequest;

/** Admin CRUD operations for festival user profiles (used by {@link AdminProfileController} and adminpanel/MCP). */
@Service
public class AdminProfileService {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt");

    private final UserRepository users;
    private final OrganizationRepository organizations;
    private final PasswordEncoder passwordEncoder;
    private final XpService xpService;
    private final ProfileArchetypeService archetypeService;

    public AdminProfileService(
            UserRepository users,
            OrganizationRepository organizations,
            PasswordEncoder passwordEncoder,
            XpService xpService,
            ProfileArchetypeService archetypeService) {
        this.users = users;
        this.organizations = organizations;
        this.passwordEncoder = passwordEncoder;
        this.xpService = xpService;
        this.archetypeService = archetypeService;
    }

    @Transactional(readOnly = true)
    public List<AdminProfileResponse> listProfiles() {
        return users.findAll(NEWEST_FIRST).stream()
                .map(AdminProfileResponse::from)
                .toList();
    }

    @Transactional
    public AdminProfileResponse createProfile(CreateProfileRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        String displayName = request.displayName().trim();
        if (displayName.isEmpty()) {
            throw new BadRequestException("Display name cannot be blank.");
        }
        if (users.existsByEmail(email)) {
            throw new ConflictException("email_taken", "An account with this email already exists.");
        }
        if (users.existsByUsername(username)) {
            throw new ConflictException("username_taken", "This username is already taken.");
        }

        UserRole desiredRole = request.role() != null ? request.role() : UserRole.USER;
        String orgName = trimToNull(request.organizationName());
        if (desiredRole == UserRole.ORGANIZATION_MEMBER && orgName == null) {
            throw new BadRequestException("Organization name is required when role is ORGANIZATION_MEMBER.");
        }

        User user = new User(email, username, passwordEncoder.encode(request.password()), displayName);
        user.setAvatarUrl(trimToNull(request.avatarUrl()));

        if (orgName != null) {
            Organization org = resolveOrCreateOrganization(orgName, Boolean.TRUE.equals(request.sponsorOrganization()));
            user.setOrganization(org);
        }
        if (desiredRole == UserRole.ADMIN) {
            user.setAdmin(true);
        }

        int targetCoins = request.coins() != null ? request.coins() : User.STARTING_COINS;
        int coinDiff = targetCoins - user.getCoins();
        if (coinDiff > 0) {
            user.addCoins(coinDiff);
        } else if (coinDiff < 0) {
            user.spendCoins(-coinDiff);
        }

        if (request.hypeLevel() != null) {
            user.setHypeLevel(request.hypeLevel());
        }

        User saved = users.save(user);

        int initialXp = request.xp() != null ? request.xp() : 0;
        if (initialXp > 0) {
            xpService.award(saved, initialXp, Instant.now());
        }

        if (request.profileType() != null) {
            saved.setProfileType(request.profileType());
            saved = users.save(saved);
        } else {
            archetypeService.refreshAndGet(saved, null);
        }

        return AdminProfileResponse.from(saved);
    }

    @Transactional
    public void deleteProfile(UUID actorId, UUID targetUserId) {
        if (actorId.equals(targetUserId)) {
            throw new BadRequestException("You cannot delete your own active admin account.");
        }
        User user = users.findById(targetUserId)
                .orElseThrow(() -> new NotFoundException("User", targetUserId));
        users.delete(user);
    }

    private Organization resolveOrCreateOrganization(String name, boolean sponsor) {
        return organizations.findByName(name)
                .orElseGet(() -> {
                    Organization created = new Organization(name);
                    created.setSponsor(sponsor);
                    return organizations.save(created);
                });
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
