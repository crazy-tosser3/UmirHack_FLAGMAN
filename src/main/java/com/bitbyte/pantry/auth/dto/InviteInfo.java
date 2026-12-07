package com.bitbyte.pantry.auth.dto;

import java.time.Instant;

import com.bitbyte.pantry.auth.model.Role;

import lombok.Getter;
import lombok.Setter;

// Для страницы регистрации по ссылке: какую роль получит пользователь
@Setter
@Getter
public class InviteInfo {
    private Role role;
    private Instant expiresAt;
    // null — без ограничений
    private Integer remainingClicks;
}
