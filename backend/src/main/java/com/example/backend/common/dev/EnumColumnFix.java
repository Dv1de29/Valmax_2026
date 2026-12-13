package com.example.backend.common.dev;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * On H2, Hibernate creates {@code @Enumerated(STRING)} fields as native {@code ENUM('A', 'B', …)} columns
 * listing the values known then, and {@code ddl-auto=update} never widens them. So adding a value to an
 * enum (a new category, role, status…) makes an older dev database reject it ("Value not permitted for
 * column"). This turns every such column into a plain {@code varchar} on start; the Java enum still limits
 * the values. Existing values and NOT NULL are kept.
 *
 * <p>Runs first, before anything writes. Only H2 has these columns ({@code information_schema} reports
 * PostgreSQL enums as {@code USER-DEFINED}), so it does nothing elsewhere. Dev only. Remove it once Flyway
 * migrations manage the schema.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
class EnumColumnFix implements ApplicationRunner {

    /** Longer than any enum value we store (entity columns use 20-30). */
    private static final int VARCHAR_LENGTH = 50;

    private static final Logger log = LoggerFactory.getLogger(EnumColumnFix.class);

    private final JdbcTemplate jdbc;

    EnumColumnFix(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        // Regular tables only: Hibernate's temporary helper tables (HTE_*) can't be altered.
        jdbc.query("""
                select c.table_name, c.column_name from information_schema.columns c
                join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
                where lower(c.data_type) = 'enum' and lower(c.table_schema) = 'public' and t.table_type = 'BASE TABLE'
                """, row -> {
            String table = row.getString(1);
            String column = row.getString(2);
            jdbc.execute("alter table \"%s\" alter column \"%s\" set data type varchar(%d)"
                    .formatted(table, column, VARCHAR_LENGTH));
            log.info("Dev schema: {}.{} is now varchar instead of a fixed ENUM", table, column);
        });
    }
}
