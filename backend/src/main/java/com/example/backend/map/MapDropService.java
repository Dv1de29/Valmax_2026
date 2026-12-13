package com.example.backend.map;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.BadRequestException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.realtime.BroadcastSocketEvent;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.leaderboard.XpService;
import com.example.backend.map.dto.MapDropClaimResponse;
import com.example.backend.map.dto.MapDropResponse;
import com.example.backend.map.dto.SpawnDropRequest;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * Hidden packages: one shared set for every player. Walking up to an active one collects it, first come first
 * served, and pays {@code rewardXp × multiplier} real XP. Organizers hide crowd-control packages at the free spot
 * furthest from a crowded place, to spread people out; those expire after {@link #BOTTLENECK_LIFETIME}.
 * Every app hears {@code DROP_SPAWNED} and {@code DROP_COLLECTED} over its socket.
 */
@Service
public class MapDropService {

    public static final String DROP_SPAWNED = "DROP_SPAWNED";
    public static final String DROP_COLLECTED = "DROP_COLLECTED";

    static final int SEED_REWARD_XP = 300;
    static final int SEED_MULTIPLIER = 1;
    /** Crowd-control packages pay 2 × 200 = 400. */
    static final int BOTTLENECK_REWARD_XP = 200;
    static final int BOTTLENECK_MULTIPLIER = 2;
    static final Duration BOTTLENECK_LIFETIME = Duration.ofMinutes(20);
    /** The map image is 2400 × 1500: a step in y (in %) is this much shorter than one in x. */
    private static final double MAP_ASPECT = 1.6;

    private final MapDropRepository drops;
    private final DropSpotRepository spots;
    private final MapLocationRepository locations;
    private final UserRepository users;
    private final XpService xp;
    private final FestivalClock clock;
    private final ApplicationEventPublisher events;

    public MapDropService(MapDropRepository drops, DropSpotRepository spots, MapLocationRepository locations,
            UserRepository users, XpService xp, FestivalClock clock, ApplicationEventPublisher events) {
        this.drops = drops;
        this.spots = spots;
        this.locations = locations;
        this.users = users;
        this.xp = xp;
        this.clock = clock;
        this.events = events;
    }

    /** The packages I see: every one still out there, plus the ones I collected. */
    @Transactional(readOnly = true)
    public List<MapDropResponse> visibleTo(UUID me) {
        Instant now = clock.now();
        return drops.findVisibleTo(me, now).stream().map(drop -> MapDropResponse.of(drop, now)).toList();
    }

    @Transactional(readOnly = true)
    public int packageXp(UUID me) {
        return drops.sumPayoutByCollector(me);
    }

    /**
     * I walked up to a package: it's mine if it's still out there. Collecting my own again pays nothing.
     * Errors: 404 {@code drop_not_found}, 409 {@code drop_taken} (someone was first), 409 {@code drop_expired}.
     */
    @Transactional
    public MapDropClaimResponse claim(UUID me, UUID dropId) {
        MapDrop drop = drops.findByIdForUpdate(dropId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "drop_not_found", "This package doesn't exist."));
        Instant now = clock.now();
        switch (drop.statusAt(now)) {
            case COLLECTED -> {
                if (drop.getCollectedBy().getId().equals(me)) {
                    return new MapDropClaimResponse(MapDropResponse.of(drop, now), 0, drops.sumPayoutByCollector(me));
                }
                throw new ConflictException("drop_taken", "Someone got to this package first.");
            }
            case EXPIRED -> throw new ConflictException("drop_expired", "This package is gone.");
            case ACTIVE -> {
                User player = users.findById(me).orElseThrow(() -> new NotFoundException("User", me));
                drop.collect(player, now);
                xp.award(player, drop.payout(), now);
            }
        }
        drops.flush(); // so the sum below counts it
        events.publishEvent(new BroadcastSocketEvent(DROP_COLLECTED, Map.of("dropId", drop.getId())));
        return new MapDropClaimResponse(MapDropResponse.of(drop, now), drop.payout(), drops.sumPayoutByCollector(me));
    }

    /**
     * An organization member hides a crowd-control package. 403 {@code not_in_organization} for anyone else;
     * 409 {@code no_free_spot} when every spot already has one.
     */
    @Transactional
    public MapDropResponse spawnAsOrganizer(UUID me, SpawnDropRequest request) {
        User organizer = users.findById(me).orElseThrow(() -> new NotFoundException("User", me));
        if (organizer.getOrganization() == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_in_organization", "Only organizers can hide packages.");
        }
        return spawn(request);
    }

    /** The same, for anyone: the dev endpoint behind the map's demo drawer. */
    @Transactional
    public MapDropResponse spawn(SpawnDropRequest request) {
        MapDrop.Reason reason = request.reason() == null ? MapDrop.Reason.BOTTLENECK : request.reason();
        if (reason == MapDrop.Reason.SEED) {
            throw new BadRequestException("Seed packages are only placed at the start.");
        }
        Instant now = clock.now();
        Set<String> taken = Set.copyOf(drops.findActiveSpotKeys(now));
        double[] source = request.sourcePinId() == null ? null : locations.findByPinId(request.sourcePinId())
                .map(location -> new double[] {location.getX() * 100, location.getY() * 100})
                .orElse(null);
        DropSpot spot = spots.findAllByOrderByPositionAsc().stream()
                .filter(candidate -> !taken.contains(candidate.getKey()))
                .max(Comparator.comparingDouble(candidate -> source == null ? 0 : distance(position(candidate), source)))
                .orElseThrow(() -> new ConflictException("no_free_spot", "Every hiding spot already has a package."));
        double[] at = position(spot);
        MapDrop drop = drops.save(new MapDrop(spot, at[0], at[1], BOTTLENECK_REWARD_XP, BOTTLENECK_MULTIPLIER, reason,
                now.plus(BOTTLENECK_LIFETIME)));
        MapDropResponse response = MapDropResponse.of(drop, now);
        events.publishEvent(new BroadcastSocketEvent(DROP_SPAWNED, Map.of("drop", response)));
        return response;
    }

    /** Hides a package at each seed spot ({@link DropSpot#isSeed()}) that never had one. Dev seed. */
    @Transactional
    public void placeSeedDrops() {
        for (DropSpot spot : spots.findAllByOrderByPositionAsc()) {
            if (spot.isSeed() && !drops.existsBySpotKeyAndReason(spot.getKey(), MapDrop.Reason.SEED)) {
                double[] at = position(spot);
                drops.save(new MapDrop(spot, at[0], at[1], SEED_REWARD_XP, SEED_MULTIPLIER, MapDrop.Reason.SEED, null));
            }
        }
    }

    /** Where a spot is, in % of the map: its anchor pin plus the offset, or the fallback without the pin. */
    private double[] position(DropSpot spot) {
        return locations.findByPinId(spot.getAnchorPinId())
                .map(anchor -> new double[] {
                        clamp(anchor.getX() * 100 + spot.getDxPercent()), clamp(anchor.getY() * 100 + spot.getDyPercent())})
                .orElse(new double[] {spot.getFallbackXPercent(), spot.getFallbackYPercent()});
    }

    private static double distance(double[] a, double[] b) {
        return Math.hypot(a[0] - b[0], (a[1] - b[1]) / MAP_ASPECT);
    }

    private static double clamp(double percent) {
        return Math.max(0, Math.min(100, percent));
    }
}
