package com.example.backend.task;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.common.error.BadRequestException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.map.MapLocation;
import com.example.backend.map.MapLocationRepository;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.dto.CreateTaskRequest;
import com.example.backend.task.dto.TaskResponse;
import com.example.backend.task.dto.UpdateTaskRequest;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

/** Admin CRUD operations for festival tasks (used by {@link AdminTaskController} and the adminpanel/MCP). */
@Service
public class AdminTaskService {

    private static final String DEFAULT_ORGANIZATION_NAME = "Valmax Festival";
    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt");

    private final TaskRepository tasks;
    private final OrganizationRepository organizations;
    private final MapLocationRepository locations;
    private final UserRepository users;

    public AdminTaskService(
            TaskRepository tasks,
            OrganizationRepository organizations,
            MapLocationRepository locations,
            UserRepository users) {
        this.tasks = tasks;
        this.organizations = organizations;
        this.locations = locations;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listTasks(boolean includeInactive) {
        return tasks.findAll(NEWEST_FIRST).stream()
                .filter(task -> includeInactive || task.isActive())
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getTask(UUID taskId) {
        return TaskResponse.from(findTask(taskId));
    }

    @Transactional
    public TaskResponse createTask(UUID creatorId, CreateTaskRequest request) {
        Organization organization = resolveOrganization(creatorId, request.organizationId());
        String title = request.title().trim();
        Task task = instantiateTask(request.type(), title, request.points(), organization);

        task.setDescription(trimToNull(request.description()));

        if (request.locationId() != null) {
            task.setLocation(findLocation(request.locationId()));
        }

        if (request.minParticipants() != null || request.maxParticipants() != null) {
            int min = request.minParticipants() != null ? request.minParticipants() : 1;
            int max = request.maxParticipants() != null ? request.maxParticipants() : min;
            applyParticipants(task, min, max);
        }

        applyWindow(task, request.startsAt(), request.endsAt());
        task.setActive(request.active() != null ? request.active() : true);

        return TaskResponse.from(tasks.save(task));
    }

    @Transactional
    public TaskResponse updateTask(UUID taskId, UpdateTaskRequest request) {
        Task task = findTask(taskId);

        if (request.title() != null) {
            String trimmed = request.title().trim();
            if (trimmed.isEmpty()) {
                throw new BadRequestException("Title cannot be blank.");
            }
            task.setTitle(trimmed);
        }
        if (request.description() != null) {
            task.setDescription(trimToNull(request.description()));
        }
        if (request.points() != null) {
            task.setPoints(request.points());
        }
        if (request.locationId() != null) {
            task.setLocation(findLocation(request.locationId()));
        }
        if (request.minParticipants() != null || request.maxParticipants() != null) {
            int min = request.minParticipants() != null ? request.minParticipants() : task.getMinParticipants();
            int max = request.maxParticipants() != null ? request.maxParticipants() : task.getMaxParticipants();
            applyParticipants(task, min, max);
        }
        if (request.startsAt() != null || request.endsAt() != null) {
            Instant startsAt = request.startsAt() != null ? request.startsAt() : task.getStartsAt();
            Instant endsAt = request.endsAt() != null ? request.endsAt() : task.getEndsAt();
            applyWindow(task, startsAt, endsAt);
        }
        if (request.active() != null) {
            task.setActive(request.active());
        }

        return TaskResponse.from(tasks.save(task));
    }

    @Transactional
    public void deleteTask(UUID taskId) {
        Task task = findTask(taskId);
        tasks.delete(task);
    }

    private Task findTask(UUID taskId) {
        return tasks.findById(taskId).orElseThrow(() -> new NotFoundException("Task", taskId));
    }

    private MapLocation findLocation(UUID locationId) {
        return locations.findById(locationId).orElseThrow(() -> new NotFoundException("MapLocation", locationId));
    }

    private Organization resolveOrganization(UUID creatorId, UUID requestedOrgId) {
        if (requestedOrgId != null) {
            return organizations.findById(requestedOrgId)
                    .orElseThrow(() -> new NotFoundException("Organization", requestedOrgId));
        }
        User creator = users.findById(creatorId).orElse(null);
        if (creator != null && creator.getOrganization() != null) {
            return creator.getOrganization();
        }
        return organizations.findByName(DEFAULT_ORGANIZATION_NAME)
                .or(() -> organizations.findAll().stream().findFirst())
                .orElseThrow(() -> new BadRequestException("No organization exists to own this task."));
    }

    private static Task instantiateTask(TaskType type, String title, int points, Organization organization) {
        return switch (type) {
            case TREASURE_HUNT -> new TreasureHuntTask(title, points, organization);
            case SNAPSHOT_CHALLENGES -> new SnapshotChallengesTask(title, points, organization);
            case SKILL_TRIALS -> new SkillTrialsTask(title, points, organization);
            case CREW_TASKS -> new CrewTasksTask(title, points, organization);
            case UGC_CONTENT -> new UgcContentTask(title, points, organization);
            case QR_CODE -> new QrCodeTask(title, points, organization);
            case ACTIVITY -> new ActivityTask(title, points, organization);
            case POP_BATTLE -> new PopBattleTask(title, points, organization, 50, 30);
        };
    }

    private static void applyParticipants(Task task, int min, int max) {
        if (min < 1 || max < min) {
            throw new BadRequestException("Participants must satisfy 1 <= min <= max.");
        }
        task.setParticipants(min, max);
    }

    private static void applyWindow(Task task, Instant startsAt, Instant endsAt) {
        if (startsAt != null && endsAt != null && endsAt.isBefore(startsAt)) {
            throw new BadRequestException("Ends At must be after Starts At.");
        }
        task.setStartsAt(startsAt);
        task.setEndsAt(endsAt);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
