package com.example.backend.task;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "snapshot_challenges_tasks")
@DiscriminatorValue("Snapshot Challenges")
public class SnapshotChallengesTask extends Task {

    protected SnapshotChallengesTask() {
        // for JPA
    }

    public SnapshotChallengesTask(String title, int points) {
        super(title, points);
    }

    @Override
    public TaskType getType() {
        return TaskType.SNAPSHOT_CHALLENGES;
    }
}
