package com.example.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.lang.reflect.Constructor;
import java.lang.reflect.Modifier;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.example.backend.organization.Organization;
import com.example.backend.user.User;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.metamodel.EntityType;

/** The Task class hierarchy: storage, polymorphic loading, and the per-kind contract. */
@DataJpaTest
class TaskInheritanceTests {

    @Autowired
    private TestEntityManager em;

    @Autowired
    private TaskRepository tasks;

    private Organization organization() {
        return em.persistAndFlush(new Organization("Organizers"));
    }

    @Test
    void subclassIsStoredInBothTablesWithItsType() {
        TreasureHuntTask task = em.persistAndFlush(new TreasureHuntTask("Find the hidden sign", 10, organization()));

        Object type = em.getEntityManager()
                .createNativeQuery("select type from tasks where id = :id")
                .setParameter("id", task.getId())
                .getSingleResult();
        Number subclassRows = (Number) em.getEntityManager()
                .createNativeQuery("select count(*) from treasure_hunt_tasks where id = :id")
                .setParameter("id", task.getId())
                .getSingleResult();

        assertThat(type).isEqualTo("Treasure Hunt");
        assertThat(subclassRows.intValue()).isEqualTo(1);
    }

    @Test
    void queryingTheParentReturnsSubclassInstances() {
        em.persistAndFlush(new SnapshotChallengesTask("Capture the mainstage drop", 50, organization()));
        em.clear();

        assertThat(tasks.findAll())
                .singleElement()
                .isInstanceOf(SnapshotChallengesTask.class)
                .extracting(Task::getType)
                .isEqualTo(TaskType.SNAPSHOT_CHALLENGES);
    }

    @Test
    void asUnwrapsLazyProxiesToTheSubclass() {
        User ana = em.persistAndFlush(new User("ana@example.com", "ana", "hash", "Ana"));
        Task task = em.persistAndFlush(new SkillTrialsTask("Hit the target", 10, organization()));
        TaskSession session = em.persistAndFlush(new TaskSession(task, ana));
        em.clear();

        Task lazy = em.find(TaskSession.class, session.getId()).getTask();

        assertThat(Task.as(lazy, SkillTrialsTask.class).getTitle()).isEqualTo("Hit the target");
    }

    @Test
    void asRejectsTheWrongSubclass() {
        Task task = em.persistAndFlush(new CrewTasksTask("Assemble the crew", 10, organization()));

        assertThatThrownBy(() -> Task.as(task, UgcContentTask.class)).isInstanceOf(IllegalStateException.class);
    }

    /** Guards future kinds: each subclass's stored type must match what getType().getValue() reports. */
    @Test
    void everyTaskSubclassDeclaresAMatchingDiscriminator() throws Exception {
        var subclasses = em.getEntityManager().getMetamodel().getEntities().stream()
                .map(EntityType::getJavaType)
                .filter(type -> Task.class.isAssignableFrom(type) && !Modifier.isAbstract(type.getModifiers()))
                .toList();
        assertThat(subclasses).hasSize(TaskType.values().length);

        for (Class<?> subclass : subclasses) {
            DiscriminatorValue discriminator = subclass.getAnnotation(DiscriminatorValue.class);
            assertThat(discriminator).as("%s needs @DiscriminatorValue", subclass.getSimpleName()).isNotNull();

            Constructor<?> constructor = subclass.getDeclaredConstructor();
            constructor.setAccessible(true);
            Task instance = (Task) constructor.newInstance();
            assertThat(instance.getType().getValue())
                    .as("%s.getType().getValue() must match its @DiscriminatorValue", subclass.getSimpleName())
                    .isEqualTo(discriminator.value());
        }
    }
}
