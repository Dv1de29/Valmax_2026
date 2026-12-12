package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "treasure_hunt_tasks")
@DiscriminatorValue("Treasure Hunt")
public class TreasureHuntTask extends Task {

    protected TreasureHuntTask() {
        // for JPA
    }

    public TreasureHuntTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.TREASURE_HUNT;
    }
}
