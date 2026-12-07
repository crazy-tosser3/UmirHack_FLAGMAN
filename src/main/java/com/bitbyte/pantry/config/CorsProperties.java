package com.bitbyte.pantry.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Настройки CORS для локальной разработки фронтенда.
 *
 * <p>Переопределяются переменной окружения {@code CORS_ALLOWED_ORIGINS}
 * (список через запятую).
 */
@ConfigurationProperties(prefix = "app.cors")
public record CorsProperties(
        @DefaultValue({"http://localhost:3000", "http://localhost:5173"}) List<String> allowedOrigins) {
}
