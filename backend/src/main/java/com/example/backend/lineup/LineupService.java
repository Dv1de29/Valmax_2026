package com.example.backend.lineup;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.time.FestivalClock;
import com.example.backend.lineup.dto.LineupArtistResponse;
import com.example.backend.lineup.dto.LineupResponse;
import com.example.backend.user.UserRepository;

/**
 * The festival line-up and each user's saved sets. The line-up lives here for now; move it to a table
 * once organizers need to edit it. Artist names are fictional test data: real names need the
 * organizer's permission (HACKSTAGE rules, Art. 9).
 */
@Service
public class LineupService {

    /** {@code day} is the festival day (1-based); a start before 06:00 is that night, after midnight. */
    private static final List<Performance> PERFORMANCES = List.of(
            new Performance("night-service", "Night Service", "House / Disco", "Ocean Drive", 1, LocalTime.of(23, 0), 90),
            new Performance("neon-tides", "Neon Tides", "Synthwave", "Mainstage", 2, LocalTime.of(22, 0), 75),
            new Performance("kira-vale", "Kira Vale", "Afro House", "Beachfront", 2, LocalTime.of(0, 30), 90),
            new Performance("lowtide-club", "Lowtide Club", "Deep House", "Ocean Drive", 3, LocalTime.of(21, 30), 60),
            new Performance("static-bloom", "Static Bloom", "Techno", "Mainstage", 3, LocalTime.of(23, 45), 120));

    private final SavedSetRepository savedSets;
    private final UserRepository users;
    private final FestivalClock clock;

    public LineupService(SavedSetRepository savedSets, UserRepository users, FestivalClock clock) {
        this.savedSets = savedSets;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public LineupResponse getLineup(UUID userId) {
        Set<String> saved = savedSets.findByUserId(userId).stream()
                .map(SavedSet::getArtistId)
                .collect(Collectors.toSet());
        return new LineupResponse(PERFORMANCES.stream()
                .map(set -> toResponse(set, saved.contains(set.id())))
                .sorted(Comparator.comparing(LineupArtistResponse::startsAt))
                .toList());
    }

    /** Saves a set; saving it again changes nothing. 404 for an unknown artist. */
    @Transactional
    public LineupArtistResponse save(UUID userId, String artistId) {
        Performance set = findSet(artistId);
        if (savedSets.findByUserIdAndArtistId(userId, artistId).isEmpty()) {
            savedSets.save(new SavedSet(users.getReferenceById(userId), artistId));
        }
        return toResponse(set, true);
    }

    /** Un-saves a set; un-saving one that isn't saved changes nothing. 404 for an unknown artist. */
    @Transactional
    public LineupArtistResponse unsave(UUID userId, String artistId) {
        Performance set = findSet(artistId);
        savedSets.findByUserIdAndArtistId(userId, artistId).ifPresent(savedSets::delete);
        return toResponse(set, false);
    }

    private Performance findSet(String artistId) {
        return PERFORMANCES.stream()
                .filter(set -> set.id().equals(artistId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Artist", artistId));
    }

    private LineupArtistResponse toResponse(Performance set, boolean saved) {
        Instant start = clock.atFestivalDay(set.day(), set.start());
        return new LineupArtistResponse(set.id(), set.name(), set.genre(), set.stage(), set.day(), start,
                start.plus(Duration.ofMinutes(set.minutes())), saved);
    }

    /** One set of the line-up. */
    private record Performance(String id, String name, String genre, String stage, int day, LocalTime start, int minutes) {
    }
}
