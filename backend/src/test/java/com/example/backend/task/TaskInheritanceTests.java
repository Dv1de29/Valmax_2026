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
        GenericTask task = em.persistAndFlush(new GenericTask("Find the hidden sign", 10, organization()));

        Object type = em.getEntityManager()
                .createNativeQuery("select type from tasks where id = :id")
                .setParameter("id", task.getId())
                .getSingleResult();
        Number subclassRows = (Number) em.getEntityManager()
                .createNativeQuery("select count(*) from generic_tasks where id = :id")
                .setParameter("id", task.getId())
                .getSingleResult();

        assertThat(type).isEqualTo("GENERIC");
        assertThat(subclassRows.intValue()).isEqualTo(1);
    }

    @Test
    void queryingTheParentReturnsSubclassInstances() {
        em.persistAndFlush(new GenericTask("Dance at the main stage", 50, organization()));
        em.clear();

        assertThat(tasks.findAll())
                .singleElement()
                .isInstanceOf(GenericTask.class)
                .extracting(Task::getType)
                .isEqualTo(TaskType.GENERIC);
    }

    @Test
    void asUnwrapsLazyProxiesToTheSubclass() {
        User ana = em.persistAndFlush(new User("ana@example.com", "ana", "hash", "Ana"));
        Task task = em.persistAndFlush(new GenericTask("Find the hidden sign", 10, organization()));
        TaskSession session = em.persistAndFlush(new TaskSession(task, ana));
        em.clear();

        Task lazy = em.find(TaskSession.class, session.getId()).getTask();

        assertThat(Task.as(lazy, GenericTask.class).getTitle()).isEqualTo("Find the hidden sign");
    }

    @Test
    void asRejectsTheWrongSubclass() {
        Task task = em.persistAndFlush(new GenericTask("Find the hidden sign", 10, organization()));

        abstract class OtherTask extends Task {
        }
        assertThatThrownBy(() -> Task.as(task, OtherTask.class)).isInstanceOf(IllegalStateException.class);
    }

    /** Guards future kinds: each subclass's stored type must match what getType() reports. */
    @Test
    void everyTaskSubclassDeclaresAMatchingDiscriminator() throws Exception {
        var subclasses = em.getEntityManager().getMetamodel().getEntities().stream()
                .map(EntityType::getJavaType)
                .filter(type -> Task.class.isAssignableFrom(type) && !Modifier.isAbstract(type.getModifiers()))
                .toList();
        assertThat(subclasses).isNotEmpty();

        for (Class<?> subclass : subclasses) {
            DiscriminatorValue discriminator = subclass.getAnnotation(DiscriminatorValue.class);
            assertThat(discriminator).as("%s needs @DiscriminatorValue", subclass.getSimpleName()).isNotNull();

            Constructor<?> constructor = subclass.getDeclaredConstructor();
            constructor.setAccessible(true);
            Task instance = (Task) constructor.newInstance();
            assertThat(instance.getType().name())
                    .as("%s.getType() must match its @DiscriminatorValue", subclass.getSimpleName())
                    .isEqualTo(discriminator.value());
        }
    }
}
