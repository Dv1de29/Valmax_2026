package com.example.backend.benibiru;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.benibiru.dto.BeNibiruRewardResponse;
import com.example.backend.benibiru.dto.ClaimBeNibiruRewardRequest;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.user.PlayerLevels;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

@Service
public class BeNibiruService {

    private final BeNibiruRewardRepository rewards;
    private final UserRepository users;

    public BeNibiruService(BeNibiruRewardRepository rewards, UserRepository users) {
        this.rewards = rewards;
        this.users = users;
    }

    @Transactional
    public BeNibiruRewardResponse claimReward(UUID userId, ClaimBeNibiruRewardRequest request) {
        User user = users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
        BeNibiruRewardType type = request.type();
        if (rewards.existsByUserIdAndCycleIdAndRewardType(userId, request.cycleId(), type)) {
            throw new ConflictException("reward_already_claimed", "You already got this BeNibiru reward in this round.");
        }
        user.addCoins(type.getCoins());
        user.addXp(type.getXp());
        rewards.save(new BeNibiruReward(user, request.cycleId(), type, request.captureId()));
        return new BeNibiruRewardResponse(
                type, type.getCoins(), type.getXp(), user.getCoins(), user.getXp(), PlayerLevels.levelFor(user.getXp()));
    }
}
