package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * A task done in person (a dance battle, a workshop, …) and confirmed by staff. The player starts it
 * and gets a one-time QR (a claim code on their {@link TaskSession}); a member of the task's
 * organization scans it and confirms, which completes it and pays the XP. The player's app hears
 * about it over the socket. See {@link ActivityTaskService}.
 */
@Entity
@Table(name = "activity_tasks")
@DiscriminatorValue("Activity")
public class ActivityTask extends Task {

    protected ActivityTask() {
        // for JPA
    }

    public ActivityTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.ACTIVITY;
    }
}
