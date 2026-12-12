package com.example.backend.common.dev;

import java.util.Arrays;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.example.backend.task.TaskType;

/**
 * Hibernate creates {@code tasks} with {@code CHECK (type in (<the kinds known then>))}, and
 * {@code ddl-auto=update} never widens it. So a dev database made before a {@link TaskType} existed
 * rejects tasks of that kind. This drops such an out-of-date check; {@code TaskType} still limits the
 * values. Dev only, like the seeder that runs it. Remove it once Flyway migrations manage the schema.
 */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
class TaskTypeCheckFix {

    private static final Logger log = LoggerFactory.getLogger(TaskTypeCheckFix.class);

    private final JdbcTemplate jdbc;

    TaskTypeCheckFix(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Drops CHECK constraints on {@code tasks.type} that don't list every task kind. H2 and PostgreSQL. */
    void dropOutdatedCheck() {
        List<String> kinds = Arrays.stream(TaskType.values()).map(TaskType::getValue).toList();
        jdbc.query("""
                select tc.constraint_name, cc.check_clause
                from information_schema.table_constraints tc
                join information_schema.check_constraints cc
                  on cc.constraint_schema = tc.constraint_schema and cc.constraint_name = tc.constraint_name
                where lower(tc.table_name) = 'tasks' and tc.constraint_type = 'CHECK'
                """, row -> {
            String name = row.getString(1);
            String clause = row.getString(2);
            boolean onType = clause.toLowerCase().contains("type") && clause.contains("'");
            boolean outdated = kinds.stream().anyMatch(kind -> !clause.contains("'" + kind + "'"));
            if (onType && outdated) {
                jdbc.execute("alter table tasks drop constraint \"" + name + "\"");
                log.info("Dev seed: dropped outdated task type check {} ({})", name, clause);
            }
        });
    }
}
