package com.bitbyte.pantry.inventory.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum BatchStatus {
    @JsonProperty("valid") VALID,
    @JsonProperty("expiring") EXPIRING,
    @JsonProperty("expired") EXPIRED
}
