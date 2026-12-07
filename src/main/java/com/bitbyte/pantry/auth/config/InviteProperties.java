package com.bitbyte.pantry.auth.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Настройки ссылок-приглашений.
 *
 * @param baseUrl шаблон ссылки; {@code {code}} подставляется кодом приглашения
 * @param ttl     срок жизни приглашения по умолчанию
 */
@ConfigurationProperties(prefix = "app.invite")
public record InviteProperties(
        @DefaultValue("http://localhost:5173/register?code={code}") String baseUrl,
        @DefaultValue("48h") Duration ttl) {
}
