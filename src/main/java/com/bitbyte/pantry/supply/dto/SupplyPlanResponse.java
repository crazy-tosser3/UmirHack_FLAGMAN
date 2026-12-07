package com.bitbyte.pantry.supply.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class SupplyPlanResponse {
    private UUID id;
    private UUID supplierId;
    private String supplierName;
    private String planNumber;
    private Instant plannedAt;
    private String status;
    private String comment;
    private String rejectionReason;
    private UUID deliveryId;
    private Instant createdAt;
    private Instant updatedAt;
    private List<Item> items;

    @Setter
    @Getter
    public static class Item {
        private UUID ingredientId;
        private String ingredientName;
        private String unit;
        private BigDecimal quantity;
    }
}
