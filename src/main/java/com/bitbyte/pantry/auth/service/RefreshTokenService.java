package com.bitbyte.pantry.auth.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.bitbyte.pantry.auth.config.AuthProperties;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.util.Hashes;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {
    private static final String TOKEN_KEY = "auth:refresh:";
    private static final String FAMILY_KEY = "auth:family:";
    private static final String USER_FAMILIES_KEY = "auth:user-families:";
    private static final String F_USER = "userId";
    private static final String F_FAMILY = "familyId";
    private static final String F_RESTAURANT = "restaurantId";
    private static final String F_USED = "usedAt";

    private final StringRedisTemplate redis;
    private final AuthProperties props;
    private final SecureRandom random = new SecureRandom();

    public record Rotation(UUID userId, UUID restaurantId, String refreshToken) {
    }

    public String issue(UUID userId, UUID restaurantId) {
        String familyId = UUID.randomUUID().toString();
        redis.opsForValue().set(FAMILY_KEY + familyId, userId.toString(), props.refreshTtl());
        redis.opsForSet().add(USER_FAMILIES_KEY + userId, familyId);
        redis.expire(USER_FAMILIES_KEY + userId, props.refreshTtl());
        return store(userId.toString(), familyId, restaurantId);
    }

    public void revokeAll(UUID userId) {
        String key = USER_FAMILIES_KEY + userId;
        var families = redis.opsForSet().members(key);
        if (families != null && !families.isEmpty()) {
            redis.delete(families.stream().map(f -> FAMILY_KEY + f).toList());
        }
        redis.delete(key);
    }

    public Rotation rotate(String token) {
        if (token == null || token.isBlank()) {
            throw invalid();
        }

        String key = TOKEN_KEY + Hashes.sha256(token);
        Map<Object, Object> data = redis.opsForHash().entries(key);
        if (data.isEmpty()) {
            throw invalid();
        }

        String userId = (String) data.get(F_USER);
        String familyId = (String) data.get(F_FAMILY);
        String restaurantId = (String) data.get(F_RESTAURANT);
        if (!Boolean.TRUE.equals(redis.hasKey(FAMILY_KEY + familyId))) {
            throw invalid();
        }

        boolean firstUse = redis.opsForHash().putIfAbsent(key, F_USED, Instant.now().toString());
        if (!firstUse) {
            redis.delete(FAMILY_KEY + familyId);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "REFRESH_TOKEN_REUSED",
                    "Refresh token уже был использован, сессия отозвана");
        }

        redis.expire(FAMILY_KEY + familyId, props.refreshTtl());
        UUID restaurant = restaurantId == null || restaurantId.isBlank() ? null : UUID.fromString(restaurantId);
        return new Rotation(UUID.fromString(userId), restaurant, store(userId, familyId, restaurant));
    }

    public void revoke(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        Object familyId = redis.opsForHash().get(TOKEN_KEY + Hashes.sha256(token), F_FAMILY);
        if (familyId != null) {
            redis.delete(FAMILY_KEY + familyId);
        }
    }

    private String store(String userId, String familyId, UUID restaurantId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        String key = TOKEN_KEY + Hashes.sha256(token);
        Map<String, String> data = new java.util.HashMap<>();
        data.put(F_USER, userId);
        data.put(F_FAMILY, familyId);
        if (restaurantId != null) {
            data.put(F_RESTAURANT, restaurantId.toString());
        }
        redis.opsForHash().putAll(key, data);
        redis.expire(key, props.refreshTtl());
        return token;
    }

    private static ApiException invalid() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                "Refresh token отсутствует или недействителен");
    }
}
