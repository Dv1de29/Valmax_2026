package com.example.backend.lineup.dto;

import java.time.Instant;

/**
 * One set in the line-up, seen by the signed-in user.
 *
 * @param stage    where it plays, e.g. {@code Ocean Drive}
 * @param genre    e.g. {@code House / Disco}
 * @param festivalDay which festival day it belongs to (a set after midnight still counts for the evening before)
 * @param saved    whether I saved it ("Save set")
 */
public record LineupArtistResponse(
        String id,
        String name,
        String genre,
        String stage,
        int festivalDay,
        Instant startsAt,
        Instant endsAt,
        boolean saved) {
}
