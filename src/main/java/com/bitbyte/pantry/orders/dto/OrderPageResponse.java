package com.bitbyte.pantry.orders.dto;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class OrderPageResponse extends PageResponse<OrderPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID id;
        private String externalOrderId;
        private String status;
        private Instant createdAt;
        private int itemsCount;
    }
}
