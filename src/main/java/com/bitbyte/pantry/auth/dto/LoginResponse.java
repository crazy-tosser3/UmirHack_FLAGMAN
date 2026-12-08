package com.bitbyte.pantry.auth.dto;

import java.util.List;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.restaurant.dto.RestaurantSummary;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class LoginResponse extends TokenResponse {
    private User user;
    private List<RestaurantSummary> restaurants;

    @Setter
    @Getter
    public static class User {
        private UUID id;
        private UUID accountId;
        private UUID orgId;
        private UUID restaurantId;
        private String restaurantName;
        private String email;
        private String name;
        private Role role;
    }
}
