package com.bitbyte.pantry.supply.dto;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class SupplyPlanPageResponse extends PageResponse<SupplyPlanPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID id;
        private UUID supplierId;
        private String supplierName;
        private String planNumber;
        private Instant plannedAt;
        private String status;
        private Instant createdAt;
        private int itemsCount;
    }
}
