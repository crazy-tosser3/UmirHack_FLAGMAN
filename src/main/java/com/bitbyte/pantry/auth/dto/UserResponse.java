package com.bitbyte.pantry.auth.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.StatusSource;
import com.bitbyte.pantry.auth.model.UserStatus;
import com.bitbyte.pantry.restaurant.dto.RestaurantSummary;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class UserResponse {
    private UUID id;
    private UUID accountId;
    private UUID orgId;
    private UUID restaurantId;
    private String restaurantName;
    private String email;
    private String name;
    private Role role;
    private UserStatus status;
    private StatusSource statusSource;
    private long statusVersion;
    private Instant createdAt;
    private Instant updatedAt;
    // null — Telegram не привязан
    private String telegramUsername;
    private boolean telegramLinked;
    private List<RestaurantSummary> restaurants;
}
