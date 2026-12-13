package com.example.backend.quest.dto;

import java.util.List;

import com.example.backend.battle.dto.PopBattleAllowanceResponse;

/**
 * {@code GET /api/quests}: every quest I can see, featured first, plus my totals.
 *
 * @param completed  one-time quests I've completed (pop battles repeat, so they don't count)
 * @param total      one-time quests on the board
 * @param xpEarned   XP from all my completed task sessions, battles included
 * @param battles    today's pop battles: used / max / remaining
 */
public record QuestBoardResponse(
        List<QuestResponse> quests,
        int completed,
        int total,
        int xpEarned,
        PopBattleAllowanceResponse battles) {
}
