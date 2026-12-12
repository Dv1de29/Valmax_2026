package com.example.backend.task;

import com.example.backend.organization.Organization;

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

    public SnapshotChallengesTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.SNAPSHOT_CHALLENGES;
    }
}
