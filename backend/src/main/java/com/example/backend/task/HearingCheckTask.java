package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * A daily hearing check around the night's shows: a "digits in noise" test on the phone in the afternoon
 * (the "before" test) and again the next morning (the "after" test). Its schedule is fixed for every
 * check ({@code hearing/HearingSchedule}); the flow, scores and rewards are in {@code hearing/}.
 */
@Entity
@Table(name = "hearing_check_tasks")
@DiscriminatorValue("Hearing Check")
public class HearingCheckTask extends Task {

    protected HearingCheckTask() {
        // for JPA
    }

    public HearingCheckTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.HEARING_CHECK;
    }
}
