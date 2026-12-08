package com.bitbyte.pantry.restaurant.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class SwitchRestaurantRequest {

    @NotNull
    private UUID restaurantId;
}
