package com.bitbyte.pantry.inventory.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;
import com.bitbyte.pantry.inventory.model.BatchStatus;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class StockBatchPageResponse extends PageResponse<StockBatchPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID batchId;
        private UUID deliveryId;
        private UUID ingredientId;
        private String ingredientName;
        private BigDecimal receivedQuantity;
        private BigDecimal remainingQuantity;
        private BigDecimal reservedQuantity;
        private BigDecimal availableQuantity;
        private Instant expiresAt;
        private BatchStatus expiryStatus;
        // 0 для просроченной партии
        private long remainingShelfLifeSeconds;
    }
}
