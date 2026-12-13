package com.example.backend.map;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.leaderboard.XpService;
import com.example.backend.map.dto.MapStateResponse;
import com.example.backend.map.dto.MapTaskResponse;
import com.example.backend.map.dto.MapUnlockResponse;
import com.example.backend.task.Task;
import com.example.backend.task.TaskRepository;
import com.example.backend.task.TaskSessionRepository;
import com.example.backend.task.TaskSessionStatus;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/**
 * A player's festival map, two separate things:
 * <ul>
 *   <li><b>Pin XP:</b> walking up to a place unlocks it once and pays its {@code unlockXp} (into the player's real
 *       XP through {@link XpService}, so it counts on the leaderboard; also tracked on its own as pin XP).</li>
 *   <li><b>Tasks on pins:</b> QR tasks and activities with a place, with the player's status. They pay their own
 *       XP through their own flows (scan, staff confirm), never through the map.</li>
 * </ul>
 * The entrance ({@link #ENTRANCE_PIN_ID}) counts as unlocked for everyone and pays nothing.
 */
@Service
public class MapService {

    /** Where everyone starts: the map module's {@code ENTRANCE_PIN_ID}. */
    public static final String ENTRANCE_PIN_ID = "acces_N";

    private final MapLocationRepository locations;
    private final MapUnlockRepository unlocks;
    private final TaskRepository tasks;
    private final TaskSessionRepository sessions;
    private final UserRepository users;
    private final XpService xp;
    private final MapDropService packages;
    private final FestivalClock clock;

    public MapService(MapLocationRepository locations, MapUnlockRepository unlocks, TaskRepository tasks,
            TaskSessionRepository sessions, UserRepository users, XpService xp, MapDropService packages,
            FestivalClock clock) {
        this.locations = locations;
        this.unlocks = unlocks;
        this.tasks = tasks;
        this.sessions = sessions;
        this.users = users;
        this.xp = xp;
        this.packages = packages;
        this.clock = clock;
    }

    /** My unlocked places, the tasks on pins I can do now, the packages I see, and my map XP. */
    @Transactional(readOnly = true)
    public MapStateResponse state(UUID me) {
        return new MapStateResponse(unlockedPinIds(me), unlocks.sumXpByUserId(me), packages.packageXp(me), mapTasks(me),
                packages.visibleTo(me));
    }

    /**
     * I walked up to {@code pinId}: unlocks it and pays its pin XP the first time; nothing the next times.
     * 404 {@code pin_not_found} for a pin that isn't on the map.
     */
    @Transactional
    public MapUnlockResponse unlock(UUID me, String pinId) {
        MapLocation location = locations.findByPinId(pinId)
                .filter(MapLocation::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "pin_not_found", "There's no place '" + pinId + "' on the map."));
        // Locked so two unlocks at once can't both pay.
        User player = users.findByIdForUpdate(me).orElseThrow(() -> new NotFoundException("User", me));
        int awarded = 0;
        if (!ENTRANCE_PIN_ID.equals(pinId) && !unlocks.existsByUserIdAndLocationId(me, location.getId())) {
            awarded = location.getUnlockXp();
            unlocks.save(new MapUnlock(player, location, awarded, clock.now()));
            xp.award(player, awarded, clock.now());
        }
        return new MapUnlockResponse(pinId, unlockedPinIds(me), awarded, unlocks.sumXpByUserId(me));
    }

    /** Dev only: forgets my unlocked places so the fog can be replayed (XP already earned stays). */
    @Transactional
    public MapStateResponse resetUnlocks(UUID me) {
        unlocks.deleteByUserId(me);
        return state(me);
    }

    private List<String> unlockedPinIds(UUID me) {
        List<String> pinIds = new ArrayList<>(List.of(ENTRANCE_PIN_ID));
        unlocks.findPinIdsByUserId(me).stream().filter(pinId -> !pinId.equals(ENTRANCE_PIN_ID)).forEach(pinIds::add);
        return pinIds;
    }

    /** What a secret quest is called on the map until it's found. */
    static final String SECRET_TITLE = "Secret quest";

    private List<MapTaskResponse> mapTasks(UUID me) {
        var now = clock.now();
        List<Task> onMap = tasks.findActiveOnMap().stream().filter(task -> task.isAvailableAt(now)).toList();
        if (onMap.isEmpty()) {
            return List.of();
        }
        Map<UUID, MapTaskResponse.Status> statuses = new HashMap<>();
        for (Object[] row : sessions.findStatusesForMember(me, onMap.stream().map(Task::getId).toList())) {
            statuses.merge((UUID) row[0], statusOf((TaskSessionStatus) row[1]), MapService::furthest);
        }
        return onMap.stream()
                .map(task -> {
                    MapTaskResponse.Status status = statuses.getOrDefault(task.getId(), MapTaskResponse.Status.AVAILABLE);
                    // A secret quest shows on its pin (the pin is the hint) but stays unnamed until I complete it.
                    boolean hidden = task.isSecret() && status != MapTaskResponse.Status.COMPLETED;
                    return new MapTaskResponse(task.getId(), MapTaskResponse.Kind.of(task.getType()),
                            task.getLocation().getPinId(), hidden ? SECRET_TITLE : task.getTitle(),
                            hidden ? null : task.getDescription(), task.getPoints(), status);
                })
                .toList();
    }

    private static MapTaskResponse.Status statusOf(TaskSessionStatus status) {
        return switch (status) {
            case COMPLETED -> MapTaskResponse.Status.COMPLETED;
            case OPEN, IN_PROGRESS -> MapTaskResponse.Status.IN_PROGRESS;
            case ABANDONED -> MapTaskResponse.Status.AVAILABLE;
        };
    }

    /** Of two sessions of the same task, the one further along wins (completed beats in progress). */
    private static MapTaskResponse.Status furthest(MapTaskResponse.Status a, MapTaskResponse.Status b) {
        return a.ordinal() >= b.ordinal() ? a : b;
    }
}
