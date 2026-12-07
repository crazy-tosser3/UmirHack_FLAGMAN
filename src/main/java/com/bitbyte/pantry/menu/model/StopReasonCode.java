package com.bitbyte.pantry.menu.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum StopReasonCode {
    @JsonProperty("insufficient_stock") INSUFFICIENT_STOCK,
    @JsonProperty("expired_ingredient") EXPIRED_INGREDIENT,
    @JsonProperty("manual") MANUAL
}
