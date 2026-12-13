package com.example.backend.lineup;

import java.time.Duration;
import java.time.Instant;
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
 * The festival line-up ({@link LineupSet}s, {@code lineup_sets}, seeded by {@code CatalogSeeder}) and each
 * user's saved sets.
 */
@Service
public class LineupService {

    private final LineupSetRepository sets;
    private final SavedSetRepository savedSets;
    private final UserRepository users;
    private final FestivalClock clock;

    public LineupService(LineupSetRepository sets, SavedSetRepository savedSets, UserRepository users, FestivalClock clock) {
        this.sets = sets;
        this.savedSets = savedSets;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public LineupResponse getLineup(UUID userId) {
        Set<String> saved = savedSets.findByUserId(userId).stream()
                .map(SavedSet::getArtistId)
                .collect(Collectors.toSet());
        return new LineupResponse(sets.findAll().stream()
                .map(set -> toResponse(set, saved.contains(set.getCode())))
                .sorted(Comparator.comparing(LineupArtistResponse::startsAt))
                .toList());
    }

    /** Saves a set; saving it again changes nothing. 404 for an unknown artist. */
    @Transactional
    public LineupArtistResponse save(UUID userId, String artistId) {
        LineupSet set = findSet(artistId);
        if (savedSets.findByUserIdAndArtistId(userId, artistId).isEmpty()) {
            savedSets.save(new SavedSet(users.getReferenceById(userId), artistId));
        }
        return toResponse(set, true);
    }

    /** Un-saves a set; un-saving one that isn't saved changes nothing. 404 for an unknown artist. */
    @Transactional
    public LineupArtistResponse unsave(UUID userId, String artistId) {
        LineupSet set = findSet(artistId);
        savedSets.findByUserIdAndArtistId(userId, artistId).ifPresent(savedSets::delete);
        return toResponse(set, false);
    }

    private LineupSet findSet(String artistId) {
        return sets.findByCode(artistId).orElseThrow(() -> new NotFoundException("Artist", artistId));
    }

    private LineupArtistResponse toResponse(LineupSet set, boolean saved) {
        Instant start = clock.atFestivalDay(set.getFestivalDay(), set.getStartTime());
        return new LineupArtistResponse(set.getCode(), set.getName(), set.getGenre(), set.getStage(), set.getFestivalDay(),
                start, start.plus(Duration.ofMinutes(set.getDurationMinutes())), saved);
    }
}
