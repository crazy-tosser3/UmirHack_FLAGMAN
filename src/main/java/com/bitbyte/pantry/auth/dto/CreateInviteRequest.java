package com.bitbyte.pantry.auth.dto;

import java.time.Instant;

import com.bitbyte.pantry.auth.model.Role;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class CreateInviteRequest {
    @NotNull
    private Role role;

    private Instant expiresAt;

    @Min(0)
    @Max(1000)
    private Integer clicks;
}
