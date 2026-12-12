package com.example.backend.lineup.dto;

import java.util.List;

/** {@code GET /api/lineup}: the sets in time order. */
public record LineupResponse(List<LineupArtistResponse> artists) {
}
