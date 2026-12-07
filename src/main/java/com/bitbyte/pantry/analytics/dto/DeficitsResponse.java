package com.bitbyte.pantry.analytics.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class DeficitsResponse extends PageResponse<DeficitsResponse.Item> {
    private Instant from;
    private Instant to;

    @Setter
    @Getter
    public static class Item {
        private UUID ingredientId;
        private String ingredientName;
        private String unit;
        private long deficitCount;
        private BigDecimal missingQuantity;
        private Instant lastDeficitAt;
    }
}
