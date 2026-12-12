package com.example.backend.leaderboard;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.leaderboard.dto.LeaderboardResponse;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/api/leaderboard")
@Validated
public class LeaderboardController {

    private final LeaderboardService leaderboard;

    public LeaderboardController(LeaderboardService leaderboard) {
        this.leaderboard = leaderboard;
    }

    /** {@code GET /api/leaderboard?period=DAILY|FESTIVAL&limit=50}: the top players and my rank. */
    @GetMapping
    public LeaderboardResponse get(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "FESTIVAL") LeaderboardPeriod period,
            @RequestParam(defaultValue = "50") @Min(1) @Max(100) int limit) {
        return leaderboard.get(CurrentUser.id(jwt), period, limit);
    }
}
