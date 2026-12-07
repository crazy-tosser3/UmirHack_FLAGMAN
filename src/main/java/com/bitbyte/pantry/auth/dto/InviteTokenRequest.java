package com.bitbyte.pantry.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class InviteTokenRequest {
    @NotBlank
    @Size(max = 100)
    private String code;
}
