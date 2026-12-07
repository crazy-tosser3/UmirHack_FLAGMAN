package com.bitbyte.pantry.auth.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Setter 
@Getter 
public class DeleteUserRequest {
    @NotNull
    private UUID userId;
}
