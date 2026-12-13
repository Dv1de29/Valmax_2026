package com.example.backend.user;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.user.dto.PlayerProgressResponse;

/** The player's progress shown on Home: XP, level, wristband, coins, hype and the festival day. */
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

    @Transactional
    public PlayerProgressResponse getProgress(UUID userId) {
        User user = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        int level = PlayerLevels.levelFor(user.getXp());
        ProfileArchetype profileType = archetypeService.refreshAndGet(user, null);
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
