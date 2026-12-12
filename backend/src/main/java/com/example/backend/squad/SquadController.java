package com.example.backend.squad;

import java.util.List;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.common.web.PageResponse;
import com.example.backend.squad.dto.CreateSquadRequest;
import com.example.backend.squad.dto.InvitableFriendResponse;
import com.example.backend.squad.dto.InviteToSquadRequest;
import com.example.backend.squad.dto.JoinSquadRequest;
import com.example.backend.squad.dto.SquadInviteResponse;
import com.example.backend.squad.dto.SquadResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * The signed-in user's squad (at most one, so paths say "me").
 *
 * <pre>
 * POST   /api/squads                      create   { "name": "…" }      → you lead it
 * GET    /api/squads/me                   my squad                      (404 not_in_squad)
 * POST   /api/squads/join                 join     { "code": "7Q2K9F" }
 * GET    /api/squads/me/invitable          my friends not in my squad   ?query=&page=&size=
 * POST   /api/squads/me/invites            invite a friend { "userId": "…" }  (any member)
 * GET    /api/squads/invites               invites waiting for my answer
 * POST   /api/squads/invites/{id}/accept   accept: I join that squad
 * POST   /api/squads/invites/{id}/decline  decline (deletes the invite)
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

    /** My friends who aren't in my squad, searchable and paged (size 1-50, default 20). */
    @GetMapping("/me/invitable")
    public PageResponse<InvitableFriendResponse> invitableFriends(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "") @Size(max = 50) String query,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return squadService.listInvitableFriends(CurrentUser.id(jwt), query, page, size);
    }

    /** Invites one of my friends to my squad (any member may); they join by accepting. */
    @PostMapping("/me/invites")
    @ResponseStatus(HttpStatus.CREATED)
    public SquadInviteResponse invite(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody InviteToSquadRequest request) {
        return squadService.invite(CurrentUser.id(jwt), request.userId());
    }

    /** Invites waiting for my answer, newest first. */
    @GetMapping("/invites")
    public List<SquadInviteResponse> myInvites(@AuthenticationPrincipal Jwt jwt) {
        return squadService.listMyInvites(CurrentUser.id(jwt));
    }

    /** Accepts an invite: I join that squad (my other invites are dropped). */
    @PostMapping("/invites/{id}/accept")
    public SquadResponse acceptInvite(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return squadService.acceptInvite(CurrentUser.id(jwt), id);
    }

    @PostMapping("/invites/{id}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void declineInvite(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        squadService.declineInvite(CurrentUser.id(jwt), id);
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
