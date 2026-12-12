package com.example.backend.battle;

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

import com.example.backend.battle.dto.PopBattleAllowanceResponse;
import com.example.backend.battle.dto.PopBattleHostResponse;
import com.example.backend.battle.dto.PopBattleRequests;
import com.example.backend.battle.dto.PopBattleResponse;
import com.example.backend.common.security.CurrentUser;

import jakarta.validation.Valid;

/** Pop battles: host one (QR), the opponent scans to join, both report taps, the server decides. */
@RestController
@RequestMapping("/api/battles/pop")
public class PopBattleController {

    private final PopBattleService battleService;

    public PopBattleController(PopBattleService battleService) {
        this.battleService = battleService;
    }

    /** {@code GET /api/battles/pop/allowance}: battles played today of the daily maximum. */
    @GetMapping("/allowance")
    public PopBattleAllowanceResponse allowance(@AuthenticationPrincipal Jwt jwt) {
        return battleService.allowance(CurrentUser.id(jwt));
    }

    /** {@code POST /api/battles/pop}: host a battle of a variant and get its join QR. */
    @PostMapping
    public PopBattleHostResponse host(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PopBattleRequests.Host request) {
        return battleService.host(CurrentUser.id(jwt), request.taskId());
    }

    /** {@code POST /api/battles/pop/join}: I scanned a host's QR; the battle starts for both of us. */
    @PostMapping("/join")
    public PopBattleResponse join(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PopBattleRequests.Join request) {
        return battleService.join(CurrentUser.id(jwt), request.code());
    }

    /** {@code GET /api/battles/pop/{id}}: one of my battles (the app's fallback after a missed socket event). */
    @GetMapping("/{battleId}")
    public PopBattleResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID battleId) {
        return battleService.get(CurrentUser.id(jwt), battleId);
    }

    /** {@code POST /api/battles/pop/{id}/taps}: my running tap total. */
    @PostMapping("/{battleId}/taps")
    public PopBattleResponse taps(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID battleId,
            @Valid @RequestBody PopBattleRequests.Taps request) {
        return battleService.reportTaps(CurrentUser.id(jwt), battleId, request.count());
    }

    /** {@code DELETE /api/battles/pop/{id}}: the host stops waiting for an opponent. */
    @DeleteMapping("/{battleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID battleId) {
        battleService.cancel(CurrentUser.id(jwt), battleId);
    }
}
