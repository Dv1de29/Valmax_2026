package com.example.backend.common.dev;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import com.example.backend.organization.Organization;
import com.example.backend.task.QrCodeTask;

/** A dev database made before a task kind existed must accept it once the fix has run. */
@DataJpaTest(properties = "app.dev-seed.enabled=true")
@Import(TaskTypeCheckFix.class)
class TaskTypeCheckFixTests {

    private static final String TYPE_CHECKS = """
            select cc.check_clause
            from information_schema.table_constraints tc
            join information_schema.check_constraints cc
              on cc.constraint_schema = tc.constraint_schema and cc.constraint_name = tc.constraint_name
            where lower(tc.table_name) = 'tasks' and tc.constraint_type = 'CHECK' and cc.check_clause like '%''%'
            """;

    @Autowired
    private TaskTypeCheckFix fix;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TestEntityManager em;

    private List<String> typeChecks() {
        return jdbc.queryForList(TYPE_CHECKS, String.class);
    }

    @Test
    void dropsTheOldTypeCheckAndKeepsTheCurrentOne() {
        // Hibernate's own check lists every kind; add one like a database created before QR tasks had.
        assertThat(typeChecks()).anyMatch(clause -> clause.contains("'QR Code'"));
        jdbc.execute("alter table tasks add constraint ck_tasks_type_old check (type in ('Treasure Hunt'))");
        Organization organizers = em.persistAndFlush(new Organization("Organizers"));
        assertThatThrownBy(() -> em.persistAndFlush(new QrCodeTask("Find the sign", 10, organizers)));
        em.clear();

        fix.dropOutdatedCheck();

        assertThat(typeChecks()).isNotEmpty().allMatch(clause -> clause.contains("'QR Code'"));
        Organization reloaded = em.find(Organization.class, organizers.getId());
        em.persistAndFlush(new QrCodeTask("Find the sign", 10, reloaded));
    }
}
