package com.bitbyte.pantry.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class ChangeStatusRequest {
    @NotBlank
    private String status;
}
