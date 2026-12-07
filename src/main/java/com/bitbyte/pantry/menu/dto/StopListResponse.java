package com.bitbyte.pantry.menu.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.bitbyte.pantry.common.dto.PageResponse;
import com.bitbyte.pantry.menu.model.StopReasonCode;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class StopListResponse extends PageResponse<StopListResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID dishId;
        private String dishName;
        @JsonProperty("isAvailable")
        private boolean available;
        private List<Reason> reasons;
        private Instant updatedAt;
    }

    @Setter
    @Getter
    public static class Reason {
        private StopReasonCode code;
        private UUID ingredientId;
        private String ingredientName;
        private BigDecimal requiredQuantity;
        private BigDecimal availableQuantity;
        private String unit;
    }
}
