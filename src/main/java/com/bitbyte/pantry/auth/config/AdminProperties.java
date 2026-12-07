package com.bitbyte.pantry.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Данные первого администратора, который создаётся при пустой таблице пользователей.
 */
@ConfigurationProperties(prefix = "app.admin")
public record AdminProperties(
        @DefaultValue("admin@flagman.local") String email,
        @DefaultValue("") String password,
        @DefaultValue("Администратор") String name) {
}
