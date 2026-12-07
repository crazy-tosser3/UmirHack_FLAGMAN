package com.bitbyte.pantry.analytics.config;

import java.time.ZoneId;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Настройки аналитики.
 *
 * @param zone часовой пояс ресторана: границы «дня» считаются в нём
 */
@ConfigurationProperties(prefix = "app.analytics")
public record AnalyticsProperties(@DefaultValue("Europe/Moscow") ZoneId zone) {
}
