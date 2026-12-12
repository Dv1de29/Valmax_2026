package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/**
 * A task with no special completion rule (yet): just the shared {@link Task} fields.
 * Also the template for new kinds of tasks: copy it, rename, add fields.
 *
 * <p>Table {@code generic_tasks} holds only the {@code id} (shared with {@code tasks});
 * a real kind would add its columns there.
 */
@Entity
@Table(name = "generic_tasks")
@DiscriminatorValue("GENERIC")
public class GenericTask extends Task {

    protected GenericTask() {
        // for JPA
    }

    public GenericTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.GENERIC;
    }
}
