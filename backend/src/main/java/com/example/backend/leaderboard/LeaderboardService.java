package com.example.backend.leaderboard;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.leaderboard.dto.LeaderboardResponse;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.dto.UserSummaryResponse;

/**
 * The leaderboards, read straight from what {@link XpService} keeps up to date: {@code FESTIVAL} ranks
 * players by total XP ({@code users.xp}), {@code DAILY} by XP earned today ({@link DailyXp}). Only players
 * with XP on the board are listed. Equal XP share a rank.
 */
@Service
public class LeaderboardService {

    private final UserRepository users;
    private final DailyXpRepository dailyXp;
    private final FestivalClock clock;

    public LeaderboardService(UserRepository users, DailyXpRepository dailyXp, FestivalClock clock) {
        this.users = users;
        this.dailyXp = dailyXp;
        this.clock = clock;
    }

    /** The top {@code limit} of {@code period}, plus my rank and XP on it. */
    @Transactional(readOnly = true)
    public LeaderboardResponse get(UUID me, LeaderboardPeriod period, int limit) {
        User myself = users.findById(me).orElseThrow(() -> new NotFoundException("User", me));
        PageRequest top = PageRequest.of(0, limit);
        return switch (period) {
            case FESTIVAL -> {
                List<Row> rows = users.findTopByXp(top).stream().map(user -> new Row(user, user.getXp())).toList();
                int myXp = myself.getXp();
                Integer myRank = myXp > 0 ? (int) users.countByXpGreaterThan(myXp) + 1 : null;
                yield new LeaderboardResponse(period, null, entries(rows, me), new LeaderboardResponse.Me(myRank, myXp));
            }
            case DAILY -> {
                LocalDate today = clock.today();
                List<Row> rows = dailyXp.findTopForDay(today, top).stream()
                        .map(day -> new Row(day.getUser(), day.getXp())).toList();
                int myXp = dailyXp.findByUserIdAndDay(me, today).map(DailyXp::getXp).orElse(0);
                Integer myRank = myXp > 0 ? (int) dailyXp.countByDayAndXpGreaterThan(today, myXp) + 1 : null;
                yield new LeaderboardResponse(period, today, entries(rows, me), new LeaderboardResponse.Me(myRank, myXp));
            }
        };
    }

    private record Row(User user, int xp) {
    }

    /** Numbers the rows, already sorted by XP: equal XP keep the rank of the first of them (1, 2, 2, 4). */
    private static List<LeaderboardResponse.Entry> entries(List<Row> rows, UUID me) {
        List<LeaderboardResponse.Entry> entries = new ArrayList<>(rows.size());
        int rank = 0;
        for (int index = 0; index < rows.size(); index++) {
            Row row = rows.get(index);
            if (index == 0 || row.xp() != rows.get(index - 1).xp()) {
                rank = index + 1;
            }
            entries.add(new LeaderboardResponse.Entry(
                    rank, UserSummaryResponse.from(row.user()), row.xp(), row.user().getId().equals(me)));
        }
        return entries;
    }
}
