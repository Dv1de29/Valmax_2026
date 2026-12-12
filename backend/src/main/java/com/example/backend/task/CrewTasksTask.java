package com.example.backend.task;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "crew_tasks")
@DiscriminatorValue("Crew Tasks")
public class CrewTasksTask extends Task {

    protected CrewTasksTask() {
        // for JPA
    }

    public CrewTasksTask(String title, int points) {
        super(title, points);
    }

    @Override
    public TaskType getType() {
        return TaskType.CREW_TASKS;
    }
}
