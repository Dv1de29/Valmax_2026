package com.example.backend.task;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "skill_trials_tasks")
@DiscriminatorValue("Skill Trials")
public class SkillTrialsTask extends Task {

    protected SkillTrialsTask() {
        // for JPA
    }

    public SkillTrialsTask(String title, int points) {
        super(title, points);
    }

    @Override
    public TaskType getType() {
        return TaskType.SKILL_TRIALS;
    }
}
