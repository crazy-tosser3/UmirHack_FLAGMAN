package com.bitbyte.pantry.orders.dto;

import java.util.List;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class ConsumptionResponse {
    private UUID orderId;
    private List<ConsumptionItem> items;
}
