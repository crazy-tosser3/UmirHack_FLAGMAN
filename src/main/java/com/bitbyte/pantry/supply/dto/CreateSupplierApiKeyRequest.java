package com.bitbyte.pantry.supply.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class CreateSupplierApiKeyRequest {

    @Size(max = 100)
    private String name;
}
