package com.bitbyte.pantry.restaurant.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum RestaurantStatus {
    @JsonProperty("active") ACTIVE,
    @JsonProperty("suspended") SUSPENDED
}
