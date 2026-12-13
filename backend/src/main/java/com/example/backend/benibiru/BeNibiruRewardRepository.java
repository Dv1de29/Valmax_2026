package com.example.backend.benibiru;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BeNibiruRewardRepository extends JpaRepository<BeNibiruReward, UUID> {

    boolean existsByUserIdAndCycleIdAndRewardType(UUID userId, String cycleId, BeNibiruRewardType rewardType);
}
