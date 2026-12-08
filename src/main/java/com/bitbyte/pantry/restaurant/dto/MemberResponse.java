package com.bitbyte.pantry.restaurant.dto;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.UserStatus;
import com.bitbyte.pantry.restaurant.model.MembershipStatus;

public record MemberResponse(
        UUID userId,
        UUID accountId,
        String name,
        String email,
        Role role,
        UserStatus status,
        MembershipStatus membershipStatus,
        Instant createdAt) {
}
