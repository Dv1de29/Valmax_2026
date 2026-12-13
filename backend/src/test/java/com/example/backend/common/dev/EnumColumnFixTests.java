package com.example.backend.common.dev;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/** A dev database whose enum column predates a new value must accept it once the fix has run. */
@DataJpaTest(properties = "app.dev-seed.enabled=true")
@Import(EnumColumnFix.class)
class EnumColumnFixTests {

    @Autowired
    private EnumColumnFix fix;

    @Autowired
    private JdbcTemplate jdbc;

    private String categoryType() {
        return jdbc.queryForObject("""
                select data_type from information_schema.columns
                where lower(table_name) = 'map_locations' and lower(column_name) = 'category'
                """, String.class);
    }

    @Test
    void widensOldEnumColumnsAndKeepsTheirValues() {
        // Like a database created when the category enum had fewer values.
        jdbc.execute("alter table map_locations alter column category set data type enum('STAGE', 'OTHER')");
        jdbc.update("insert into map_locations (id, pin_id, name, category, x, y, active, version, created_at, updated_at) "
                + "values (random_uuid(), 'old', 'Old stage', 'STAGE', 0.5, 0.5, true, 0, now(), now())");
        assertThatThrownBy(() -> jdbc.update("update map_locations set category = 'LANDMARK'"));

        fix.run(new DefaultApplicationArguments());

        assertThat(categoryType()).isEqualToIgnoringCase("character varying");
        assertThat(jdbc.queryForObject("select category from map_locations where pin_id = 'old'", String.class))
                .isEqualTo("STAGE");
        jdbc.update("update map_locations set category = 'LANDMARK' where pin_id = 'old'");
    }
}
