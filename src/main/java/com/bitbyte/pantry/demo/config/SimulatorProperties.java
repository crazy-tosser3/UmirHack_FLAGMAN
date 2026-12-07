package com.bitbyte.pantry.demo.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Управление симулятором заказов и поставок. */
@ConfigurationProperties(prefix = "app.simulator")
public record SimulatorProperties(
        @DefaultValue("false") boolean enabled,
        @DefaultValue("5000") long intervalMs) {
}
