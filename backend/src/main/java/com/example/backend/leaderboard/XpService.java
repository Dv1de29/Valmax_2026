package com.example.backend.leaderboard;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.time.FestivalClock;
import com.example.backend.user.User;

/**
 * The one way to give a player XP: it raises their total ({@code users.xp}, the festival leaderboard) and
 * that day's {@link DailyXp} (the daily leaderboard) together, so both boards are always up to date.
 * Never call {@code User.addXp} directly.
 */
@Service
public class XpService {

    private final DailyXpRepository dailyXp;

    public XpService(DailyXpRepository dailyXp) {
        this.dailyXp = dailyXp;
    }

    /** Gives {@code player} {@code amount} XP earned at {@code at}. Call inside the caller's transaction. */
    @Transactional
    public void award(User player, int amount, Instant at) {
        if (amount == 0) {
            return;
        }
        player.addXp(amount);
        LocalDate day = LocalDate.ofInstant(at, FestivalClock.ZONE);
        dailyXp.findByUserIdAndDay(player.getId(), day)
                .orElseGet(() -> dailyXp.save(new DailyXp(player, day)))
                .addXp(amount);
    }
}
