package com.bitbyte.pantry.restaurant.dto;

import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.restaurant.model.RestaurantStatus;

public record RestaurantSummary(
        UUID id,
        UUID orgId,
        String name,
        RestaurantStatus status,
        Role role) {
}
