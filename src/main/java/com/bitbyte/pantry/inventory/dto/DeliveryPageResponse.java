package com.bitbyte.pantry.inventory.dto;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class DeliveryPageResponse extends PageResponse<DeliveryPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID id;
        private String deliveryNumber;
        private Instant receivedAt;
        private String status;
        private int itemsCount;
    }
}
