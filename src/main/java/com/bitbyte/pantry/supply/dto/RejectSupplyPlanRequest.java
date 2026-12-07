package com.bitbyte.pantry.supply.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class RejectSupplyPlanRequest {

    @Size(max = 500)
    private String reason;
}
