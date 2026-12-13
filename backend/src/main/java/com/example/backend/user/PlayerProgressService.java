package com.example.backend.user;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.user.dto.PlayerProgressResponse;
import com.example.backend.user.dto.UserProfileResponse;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A player's progress: XP, level, wristband, coins, hype, the festival day and their archetype. Mine on Home
 * and Profile; anyone's on their profile page.
 */
@Service
public class PlayerProgressService {

    private final UserRepository users;
    private final FestivalClock clock;
    private final ProfileArchetypeService archetypeService;

    public PlayerProgressService(
            UserRepository users,
            FestivalClock clock,
            ProfileArchetypeService archetypeService) {
        this.users = users;
        this.clock = clock;
        this.archetypeService = archetypeService;
    }

    /** My progress; recomputes my archetype first. */
    @Transactional
    public PlayerProgressResponse getProgress(UUID userId) {
        User user = find(userId);
        return progressOf(user, archetypeService.refreshAndGet(user, null));
    }

    /**
     * A player's profile page. Mine recomputes my archetype like {@link #getProgress}; another player's shows
     * their stored one, so viewing a profile never writes to someone else's row. 404 for an unknown id.
     */
    @Transactional
    public UserProfileResponse getProfile(UUID viewerId, UUID userId) {
        User user = find(userId);
        boolean me = user.getId().equals(viewerId);
        ProfileArchetype profileType = me ? archetypeService.refreshAndGet(user, null) : user.getProfileType();
        return new UserProfileResponse(UserSummaryResponse.from(user), progressOf(user, profileType), me);
    }

    private User find(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private PlayerProgressResponse progressOf(User user, ProfileArchetype profileType) {
        int level = PlayerLevels.levelFor(user.getXp());
        return new PlayerProgressResponse(
                user.getXp(),
                level,
                PlayerLevels.levelStartXp(level),
                PlayerLevels.levelStartXp(level + 1),
                PlayerLevels.wristbandFor(level),
                user.getCoins(),
                user.getHypeLevel(),
                User.MAX_HYPE,
                clock.festivalDay().isPresent() ? clock.festivalDay().getAsInt() : null,
                clock.festivalDays(),
                profileType);
    }
}
