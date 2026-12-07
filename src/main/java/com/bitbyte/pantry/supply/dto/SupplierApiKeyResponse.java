package com.bitbyte.pantry.supply.dto;

import java.time.Instant;
import java.util.UUID;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class SupplierApiKeyResponse {
    private UUID id;
    private String name;
    private Instant createdAt;
    private Instant lastUsedAt;
}
