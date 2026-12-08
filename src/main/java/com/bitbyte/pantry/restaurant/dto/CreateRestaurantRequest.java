package com.bitbyte.pantry.restaurant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class CreateRestaurantRequest {

    @NotBlank
    @Size(max = 150)
    private String name;
}
