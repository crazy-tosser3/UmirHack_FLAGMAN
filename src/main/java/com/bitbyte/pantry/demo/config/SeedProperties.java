package com.bitbyte.pantry.demo.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Управление демо-данными. */
@ConfigurationProperties(prefix = "app.seed")
public record SeedProperties(@DefaultValue("true") boolean enabled) {
}
