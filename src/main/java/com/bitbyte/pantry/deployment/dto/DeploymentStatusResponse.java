package com.bitbyte.pantry.deployment.dto;

import java.time.Instant;
import java.util.UUID;

public record DeploymentStatusResponse(
        String mode,
        String activationState,
        String status,
        boolean activated,
        boolean activationRequired,
        boolean snapshotPresent,
        UUID instanceId,
        UUID restaurantId,
        UUID orgId,
        Instant lastSyncAt,
        Instant graceUntil,
        long lastStatusVersion,
        long offlineTtlSeconds,
        long graceSeconds,
        String supportUrl) {
}
