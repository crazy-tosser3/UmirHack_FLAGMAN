package com.bitbyte.pantry.deployment.model;

import java.util.Locale;

public enum DeploymentMode {
    SELF_HOSTED,
    CLOUD;

    public static DeploymentMode from(String value) {
        if (value == null || value.isBlank()) {
            return SELF_HOSTED;
        }
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "cloud" -> CLOUD;
            case "self_hosted", "self-hosted", "selfhosted" -> SELF_HOSTED;
            default -> throw new IllegalArgumentException("Неизвестный режим развёртывания: " + value);
        };
    }

    public String apiValue() {
        return name().toLowerCase(Locale.ROOT);
    }
}
