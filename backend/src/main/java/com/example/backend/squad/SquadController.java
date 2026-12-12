package com.example.backend.squad;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.squad.dto.CreateSquadRequest;
import com.example.backend.squad.dto.JoinSquadRequest;
import com.example.backend.squad.dto.SquadResponse;

import jakarta.validation.Valid;

/**
 * The signed-in user's squad (at most one, so paths say "me").
 *
 * <pre>
 * POST   /api/squads                      create   { "name": "…" }      → you lead it
 * GET    /api/squads/me                   my squad                      (404 not_in_squad)
 * POST   /api/squads/join                 join     { "code": "7Q2K9F" }
 * POST   /api/squads/me/leave             leave
 * DELETE /api/squads/me/members/{userId}  remove a member              (leader)
 * DELETE /api/squads/me                   delete the squad             (leader)
 * </pre>
 */
@RestController
@RequestMapping("/api/squads")
public class SquadController {

    private final SquadService squadService;

    public SquadController(SquadService squadService) {
        this.squadService = squadService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SquadResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateSquadRequest request) {
        return squadService.create(CurrentUser.id(jwt), request.name());
    }

    @GetMapping("/me")
    public SquadResponse mySquad(@AuthenticationPrincipal Jwt jwt) {
        return squadService.getMySquad(CurrentUser.id(jwt));
    }

    @PostMapping("/join")
    public SquadResponse join(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody JoinSquadRequest request) {
        return squadService.join(CurrentUser.id(jwt), request.code());
    }

    @PostMapping("/me/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leave(@AuthenticationPrincipal Jwt jwt) {
        squadService.leave(CurrentUser.id(jwt));
    }

    @DeleteMapping("/me/members/{userId}")
    public SquadResponse removeMember(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID userId) {
        return squadService.removeMember(CurrentUser.id(jwt), userId);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt) {
        squadService.delete(CurrentUser.id(jwt));
    }
}
