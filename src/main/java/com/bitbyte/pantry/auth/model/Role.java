package com.bitbyte.pantry.auth.model;

import java.util.Locale;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum Role {
    @JsonProperty("admin") ADMIN,
    @JsonProperty("manager") MANAGER,
    @JsonProperty("employee") EMPLOYEE,
    @JsonProperty("supplier") SUPPLIER;

    /** Разбирает значение из claim JWT (например, {@code admin}). */
    public static Role fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("JWT role claim is missing");
        }
        return Role.valueOf(value.trim().toUpperCase(Locale.ROOT));
    }
}
