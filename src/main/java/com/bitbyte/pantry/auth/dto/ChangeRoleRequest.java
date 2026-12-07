package com.bitbyte.pantry.auth.dto;

import com.bitbyte.pantry.auth.model.Role;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class ChangeRoleRequest {
    @NotNull
    private Role role;
}
