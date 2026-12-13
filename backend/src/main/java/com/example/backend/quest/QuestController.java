package com.example.backend.quest;

import com.example.backend.common.security.CurrentUser;
import com.example.backend.quest.dto.QuestBoardResponse;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The player's quest board. */
@RestController
@RequestMapping("/api/quests")
public class QuestController {

    private final QuestService quests;

    public QuestController(QuestService quests) {
        this.quests = quests;
    }

    /** {@code GET /api/quests}: every quest I can see with my status, plus my totals and today's battles. */
    @GetMapping
    public QuestBoardResponse board(@AuthenticationPrincipal Jwt jwt) {
        return quests.board(CurrentUser.id(jwt));
    }
}
