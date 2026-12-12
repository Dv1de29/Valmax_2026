package com.example.backend.common.time;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** The clock behind {@link FestivalClock}. Tests replace it (a {@code @Primary Clock}) to control time. */
@Configuration
class TimeConfig {

    @Bean
    Clock systemClock() {
        return Clock.system(FestivalClock.ZONE);
    }
}
