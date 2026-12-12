package com.example.backend.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Turns on Spring's {@code TaskScheduler} (auto-configured), used to run one-off jobs at a set time,
 * e.g. deciding a pop battle when its time is up ({@code PopBattleService}).
 */
@Configuration
@EnableScheduling
class SchedulingConfig {
}
