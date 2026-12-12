package com.example.backend.task;

import com.example.backend.organization.Organization;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "ugc_content_tasks")
@DiscriminatorValue("UGC Content")
public class UgcContentTask extends Task {

    protected UgcContentTask() {
        // for JPA
    }

    public UgcContentTask(String title, int points, Organization organization) {
        super(title, points, organization);
    }

    @Override
    public TaskType getType() {
        return TaskType.UGC_CONTENT;
    }
}
