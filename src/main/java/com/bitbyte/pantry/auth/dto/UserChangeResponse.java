package com.bitbyte.pantry.auth.dto;

import java.time.Instant;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.UserStatus;

import lombok.Getter;
import lombok.Setter;

// Ответ на смену роли или статуса: только измененное поле
@Setter
@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UserChangeResponse {
    private UUID id;
    private Role role;
    private UserStatus status;
    private Instant updatedAt;
}
