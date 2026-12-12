package com.example.backend.lineup;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.lineup.dto.LineupArtistResponse;
import com.example.backend.lineup.dto.LineupResponse;

@RestController
@RequestMapping("/api/lineup")
public class LineupController {

    private final LineupService lineupService;

    public LineupController(LineupService lineupService) {
        this.lineupService = lineupService;
    }

    /** {@code GET /api/lineup}: every set in time order, with which ones I saved. */
    @GetMapping
    public LineupResponse lineup(@AuthenticationPrincipal Jwt jwt) {
        return lineupService.getLineup(CurrentUser.id(jwt));
    }

    /** {@code PUT /api/lineup/{id}/save}: save a set (idempotent). */
    @PutMapping("/{id}/save")
    public LineupArtistResponse save(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        return lineupService.save(CurrentUser.id(jwt), id);
    }

    /** {@code DELETE /api/lineup/{id}/save}: un-save a set (idempotent). */
    @DeleteMapping("/{id}/save")
    public LineupArtistResponse unsave(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        return lineupService.unsave(CurrentUser.id(jwt), id);
    }
}
