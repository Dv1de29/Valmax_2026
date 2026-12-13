package com.example.backend.user;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.NotFoundException;
import com.example.backend.lineup.SavedSetRepository;
import com.example.backend.map.MapLocationRepository;
import com.example.backend.map.MapUnlockRepository;
import com.example.backend.prize.WonPrizeRepository;
import com.example.backend.squad.SquadMemberRepository;

/**
 * Computes and persists a user's {@link ProfileArchetype} from real backend activity.
 *
 * <p>Edge cases handled server-side:
 * <ul>
 *   <li><b>Redeemed vouchers:</b> counts all prizes ever won or bought (active + used + expired)
 *       via {@link WonPrizeRepository#countByUserId}, so redeeming never penalizes {@code DROP_HUNTER}.</li>
 *   <li><b>Welcome coins:</b> subtracts {@link User#STARTING_COINS} (1000) so new accounts never
 *       jump straight to {@code DROP_HUNTER}.</li>
 *   <li><b>Hysteresis:</b> once a player holds a playstyle archetype with score &gt; 0, a challenger
 *       must beat it by at least {@value #HYSTERESIS_MARGIN} points to switch, preventing flickering.</li>
 *   <li><b>Solo squad, division-by-zero, ties, XP-only leveling:</b> guarded with deterministic
 *       priority ordering and safe fallbacks.</li>
 * </ul>
 */
@Service
public class ProfileArchetypeService {

    /** Challenger must lead the player's current playstyle score by at least this margin to switch. */
    static final int HYSTERESIS_MARGIN = 10;

    private static final List<ProfileArchetype> PLAYSTYLE_PRIORITY = List.of(
            ProfileArchetype.ROCKSTAR,
            ProfileArchetype.SQUAD_CAPTAIN,
            ProfileArchetype.NIGHT_SCOUT,
            ProfileArchetype.DROP_HUNTER,
            ProfileArchetype.PARTY_SOUL);

    private final UserRepository users;
    private final SavedSetRepository savedSets;
    private final WonPrizeRepository wonPrizes;
    private final SquadMemberRepository squadMembers;
    private final MapUnlockRepository mapUnlocks;
    private final MapLocationRepository mapLocations;

    public ProfileArchetypeService(
            UserRepository users,
            SavedSetRepository savedSets,
            WonPrizeRepository wonPrizes,
            SquadMemberRepository squadMembers,
            MapUnlockRepository mapUnlocks,
            MapLocationRepository mapLocations) {
        this.users = users;
        this.savedSets = savedSets;
        this.wonPrizes = wonPrizes;
        this.squadMembers = squadMembers;
        this.mapUnlocks = mapUnlocks;
        this.mapLocations = mapLocations;
    }

    /** Recomputes and persists {@code user.profileType} by user id (used by {@code POST /api/users/me/profile-type}). */
    @Transactional
    public ProfileArchetype syncForUser(UUID userId, Double clientDiscoveryPercent) {
        User user = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        return refreshAndGet(user, clientDiscoveryPercent);
    }

    /** Recomputes and persists {@code user.profileType} inside an existing transaction. */
    @Transactional
    public ProfileArchetype refreshAndGet(User user, Double clientDiscoveryPercent) {
        UUID userId = user.getId();
        int level = PlayerLevels.levelFor(user.getXp());
        Wristband wristband = PlayerLevels.wristbandFor(level);

        long totalPrizes = wonPrizes.countByUserId(userId);
        long savedSetCount = savedSets.countByUserId(userId);
        long squadSize = squadMembers.findByUserId(userId)
                .map(member -> squadMembers.countBySquadId(member.getSquad().getId()))
                .orElse(0L);

        double serverDiscovery = computeServerDiscoveryPercent(userId);
        double discoveryPercent = clientDiscoveryPercent != null && Double.isFinite(clientDiscoveryPercent)
                ? Math.max(serverDiscovery, clamp(clientDiscoveryPercent))
                : serverDiscovery;

        ProfileArchetype resolved = resolve(
                user.getProfileType(),
                level,
                user.getXp(),
                wristband,
                user.getCoins(),
                user.getHypeLevel(),
                User.MAX_HYPE,
                discoveryPercent,
                squadSize,
                savedSetCount,
                totalPrizes);

        if (user.getProfileType() != resolved) {
            user.setProfileType(resolved);
            users.save(user);
        }
        return resolved;
    }

    /** Pure deterministic allocator — easy to unit test directly. */
    static ProfileArchetype resolve(
            ProfileArchetype current,
            int level,
            int xp,
            Wristband wristband,
            int coins,
            int hypeLevel,
            int maxHype,
            double discoveryPercent,
            long squadSize,
            long savedSets,
            long totalPrizes) {

        int safeLevel = Math.max(0, level);
        int safeXp = Math.max(0, xp);
        int safeHype = Math.max(0, hypeLevel);
        int safeMaxHype = Math.max(0, maxHype);
        double safeDiscovery = Double.isFinite(discoveryPercent) ? clamp(discoveryPercent) : 0.0;
        long safeSquad = Math.max(0L, squadSize);
        long safeSets = Math.max(0L, savedSets);
        long safePrizes = Math.max(0L, totalPrizes);
        int earnedCoins = Math.max(0, coins - User.STARTING_COINS);

        // 1. Top veteran gate
        if (wristband == Wristband.LEGEND || safeLevel >= 10) {
            return ProfileArchetype.MAINSTAGE_LEGEND;
        }

        // 2. Starter gate (welcome coins do not skip Rookie)
        boolean isStarter = safeLevel <= 1
                && safeXp < 150
                && safeHype == 0
                && safeDiscovery < 15.0
                && safeSets == 0
                && safeSquad <= 1
                && safePrizes == 0
                && earnedCoins < 200;
        if (isStarter) {
            return ProfileArchetype.ROOKIE;
        }

        // 3. Weighted playstyle scores (0..100)
        Map<ProfileArchetype, Double> scores = new EnumMap<>(ProfileArchetype.class);
        scores.put(ProfileArchetype.PARTY_SOUL,
                safeMaxHype > 0 ? clamp(((double) safeHype / safeMaxHype) * 100.0) : 0.0);
        scores.put(ProfileArchetype.NIGHT_SCOUT,
                safeDiscovery >= 10.0 ? clamp(safeDiscovery * 1.3) : 0.0);
        scores.put(ProfileArchetype.SQUAD_CAPTAIN,
                safeSquad >= 2 ? clamp(safeSquad * 22.0) : 0.0);
        scores.put(ProfileArchetype.ROCKSTAR,
                safeSets > 0 ? clamp(safeSets * 22.0 + safeLevel * 4.0) : 0.0);
        scores.put(ProfileArchetype.DROP_HUNTER,
                (safePrizes > 0 || earnedCoins >= 200)
                        ? clamp(safePrizes * 28.0 + Math.min(35.0, earnedCoins / 40.0))
                        : 0.0);

        ProfileArchetype best = PLAYSTYLE_PRIORITY.get(0);
        double bestScore = scores.get(best);
        for (int i = 1; i < PLAYSTYLE_PRIORITY.size(); i++) {
            ProfileArchetype candidate = PLAYSTYLE_PRIORITY.get(i);
            double candidateScore = scores.get(candidate);
            if (candidateScore > bestScore) {
                best = candidate;
                bestScore = candidateScore;
            }
        }

        // Fallback when all playstyle scores are 0 (e.g. XP-only leveling)
        if (bestScore == 0.0) {
            return safeLevel <= 2 ? ProfileArchetype.ROOKIE : ProfileArchetype.PARTY_SOUL;
        }

        // Hysteresis: keep current playstyle archetype unless the challenger leads by >= HYSTERESIS_MARGIN
        if (current != null && scores.containsKey(current)) {
            double currentScore = scores.get(current);
            if (currentScore > 0.0 && best != current && (bestScore - currentScore) < HYSTERESIS_MARGIN) {
                return current;
            }
        }

        return best;
    }

    private double computeServerDiscoveryPercent(UUID userId) {
        long totalLocations = mapLocations.countByActiveTrue();
        if (totalLocations <= 0) {
            return 0.0;
        }
        int unlocked = mapUnlocks.findPinIdsByUserId(userId).size();
        return clamp((unlocked * 100.0) / totalLocations);
    }

    private static double clamp(double value) {
        return Math.min(100.0, Math.max(0.0, value));
    }
}
