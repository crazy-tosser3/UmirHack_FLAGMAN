package com.bitbyte.pantry.inventory.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class StockPageResponse extends PageResponse<StockPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID ingredientId;
        private String name;
        private String unit;
        private BigDecimal totalQuantity;
        private BigDecimal availableQuantity;
        private BigDecimal reservedQuantity;
        private BigDecimal expiredQuantity;
        private Instant nearestExpiryAt;
    }
}
