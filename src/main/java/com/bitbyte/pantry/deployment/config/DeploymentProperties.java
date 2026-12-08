package com.bitbyte.pantry.deployment.config;

import java.time.Duration;
import java.util.UUID;

import org.springframework.boot.context.properties.ConfigurationProperties;

import com.bitbyte.pantry.deployment.model.DeploymentMode;

@ConfigurationProperties(prefix = "app.deployment")
public record DeploymentProperties(
        String mode,
        boolean activationRequired,
        String restaurantId,
        String orgId,
        String registryUrl,
        String supportUrl,
        Duration offlineTtl,
        Duration offlineGrace,
        boolean syncEnabled,
        long syncIntervalMs) {

    public DeploymentMode deploymentMode() {
        return DeploymentMode.from(mode);
    }

    public UUID restaurantUuid() {
        return parseUuid(restaurantId);
    }

    public UUID orgUuid() {
        return parseUuid(orgId);
    }

    private static UUID parseUuid(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return UUID.fromString(value.trim());
    }
}
