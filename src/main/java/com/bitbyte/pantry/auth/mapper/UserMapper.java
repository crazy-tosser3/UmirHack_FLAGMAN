package com.bitbyte.pantry.auth.mapper;

import com.bitbyte.pantry.auth.dto.LoginResponse;
import com.bitbyte.pantry.auth.dto.UserResponse;
import com.bitbyte.pantry.auth.entity.UserEntity;

/**
 * Преобразование {@link UserEntity} в DTO ответов.
 *
 * <p>Маппер намеренно статический и без состояния: его используют и сервисы
 * авторизации, и админский сервис, чтобы формат пользователя был одинаковым.
 */
public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(UserEntity user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setAccountId(user.getAccountId());
        response.setOrgId(user.getOrgId());
        response.setEmail(user.getEmail());
        response.setName(user.getName());
        response.setRole(user.getRole());
        response.setStatus(user.getStatus());
        response.setStatusSource(user.getStatusSource());
        response.setStatusVersion(user.getStatusVersion());
        response.setCreatedAt(user.getCreatedAt());
        response.setUpdatedAt(user.getUpdatedAt());
        response.setTelegramLinked(user.getTelegramId() != null);
        response.setTelegramUsername(user.getTelegramUsername());
        return response;
    }

    public static LoginResponse.User toLoginUser(UserEntity user) {
        LoginResponse.User dto = new LoginResponse.User();
        dto.setId(user.getId());
        dto.setAccountId(user.getAccountId());
        dto.setOrgId(user.getOrgId());
        dto.setEmail(user.getEmail());
        dto.setName(user.getName());
        dto.setRole(user.getRole());
        return dto;
    }
}
