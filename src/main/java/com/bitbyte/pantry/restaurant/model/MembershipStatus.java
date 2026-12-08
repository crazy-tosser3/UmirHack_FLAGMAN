package com.bitbyte.pantry.restaurant.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum MembershipStatus {
    @JsonProperty("active") ACTIVE,
    @JsonProperty("disabled") DISABLED
}
