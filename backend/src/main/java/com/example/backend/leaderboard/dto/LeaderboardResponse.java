package com.example.backend.leaderboard.dto;

import java.time.LocalDate;
import java.util.List;

import com.example.backend.leaderboard.LeaderboardPeriod;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * A leaderboard: the top players and where I stand.
 *
 * @param day     the festival day of a {@code DAILY} board; {@code null} for {@code FESTIVAL}
 * @param entries most XP first; equal XP share a rank (1, 2, 2, 4)
 * @param me      my place, even when I'm not in {@code entries}
 */
public record LeaderboardResponse(LeaderboardPeriod period, LocalDate day, List<Entry> entries, Me me) {

    /** One player on the board. {@code isMe} marks my own row. */
    public record Entry(int rank, UserSummaryResponse user, int xp, boolean isMe) {
    }

    /** My XP on this board and my rank; {@code rank} is {@code null} while I have no XP on it. */
    public record Me(Integer rank, int xp) {
    }
}
