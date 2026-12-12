package com.example.backend.friendship;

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
import com.example.backend.friendship.dto.FriendshipResponse;
import com.example.backend.friendship.dto.SendFriendRequest;
import com.example.backend.user.dto.UserSearchResultResponse;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/**
 * The signed-in user's friends and friend requests. Lists are paged: {@code ?page=0&size=10}
 * (page from 0, size 1-50, default 10).
 *
 * <pre>
 * GET    /api/friends                         my friends (by name)
 * GET    /api/friends/suggested?limit=10      random people I could add
 * DELETE /api/friends/{userId}                unfriend
 * GET    /api/friends/requests/incoming       requests waiting for my answer (newest first)
 * GET    /api/friends/requests/outgoing       requests I sent (newest first)
 * POST   /api/friends/requests                send   { "userId": "…" }
 * POST   /api/friends/requests/{id}/accept    accept one sent to me
 * POST   /api/friends/requests/{id}/decline   decline one sent to me
 * DELETE /api/friends/requests/{id}           cancel one I sent
 * </pre>
 */
@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendshipService friendshipService;

    public FriendController(FriendshipService friendshipService) {
        this.friendshipService = friendshipService;
    }

    @GetMapping
    public PageResponse<FriendshipResponse> friends(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
        return friendshipService.listFriends(CurrentUser.id(jwt), page, size);
    }

    /** Random people I could add (no friendship or pending request either way). {@code limit} 1-50. */
    @GetMapping("/suggested")
    public List<UserSearchResultResponse> suggested(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int limit) {
        return friendshipService.suggested(CurrentUser.id(jwt), limit);
    }

    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeFriend(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID userId) {
        friendshipService.removeFriend(CurrentUser.id(jwt), userId);
    }

    @GetMapping("/requests/incoming")
    public PageResponse<FriendshipResponse> incomingRequests(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
        return friendshipService.listIncomingRequests(CurrentUser.id(jwt), page, size);
    }

    @GetMapping("/requests/outgoing")
    public PageResponse<FriendshipResponse> outgoingRequests(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size) {
        return friendshipService.listOutgoingRequests(CurrentUser.id(jwt), page, size);
    }

    /** Returns {@code REQUEST_SENT}, or {@code FRIENDS} if they had already asked me. */
    @PostMapping("/requests")
    public FriendshipResponse sendRequest(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SendFriendRequest request) {
        return friendshipService.sendRequest(CurrentUser.id(jwt), request.userId());
    }

    @PostMapping("/requests/{id}/accept")
    public FriendshipResponse accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return friendshipService.accept(CurrentUser.id(jwt), id);
    }

    @PostMapping("/requests/{id}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decline(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        friendshipService.decline(CurrentUser.id(jwt), id);
    }

    @DeleteMapping("/requests/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        friendshipService.cancel(CurrentUser.id(jwt), id);
    }
}
