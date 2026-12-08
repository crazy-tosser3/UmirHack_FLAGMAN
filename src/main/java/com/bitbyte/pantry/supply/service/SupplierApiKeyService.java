package com.bitbyte.pantry.supply.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.UserStatus;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.util.Hashes;
import com.bitbyte.pantry.supply.dto.SupplierApiKeyCreatedResponse;
import com.bitbyte.pantry.supply.dto.SupplierApiKeyResponse;
import com.bitbyte.pantry.supply.entity.SupplierApiKeyEntity;
import com.bitbyte.pantry.supply.repository.SupplierApiKeyRepository;

import lombok.RequiredArgsConstructor;

/**
 * API-ключи поставщика.
 *
 * <p>Ключ имеет вид {@code pantry-<UUID4>}, в БД хранится только его SHA-256.
 * Открытое значение возвращается один раз при создании.
 */
@Service
@RequiredArgsConstructor
public class SupplierApiKeyService {

    public static final String KEY_PREFIX = "pantry-";

    private static final String DEFAULT_KEY_NAME = "API-ключ";
    private static final int TOUCH_INTERVAL_SECONDS = 60;

    private final SupplierApiKeyRepository keyRepo;
    private final UserRepository userRepo;

    public record Authenticated(UUID userId, UUID keyId, UUID accountId, UUID orgId) {
    }

    @Transactional
    public SupplierApiKeyCreatedResponse create(UUID userId, String name) {
        UserEntity user = supplier(userId);
        String rawKey = KEY_PREFIX + UUID.randomUUID();
        String keyName = name == null || name.isBlank() ? DEFAULT_KEY_NAME : name.trim();

        SupplierApiKeyEntity key = keyRepo.saveAndFlush(
                new SupplierApiKeyEntity(user, keyName, Hashes.sha256(rawKey)));

        SupplierApiKeyCreatedResponse response = new SupplierApiKeyCreatedResponse();
        fill(response, key);
        response.setApiKey(rawKey);
        return response;
    }

    @Transactional(readOnly = true)
    public List<SupplierApiKeyResponse> list(UUID userId) {
        return keyRepo.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(userId).stream()
                .map(key -> {
                    SupplierApiKeyResponse response = new SupplierApiKeyResponse();
                    fill(response, key);
                    return response;
                })
                .toList();
    }

    @Transactional
    public void revoke(UUID userId, UUID keyId) {
        SupplierApiKeyEntity key = keyRepo.findByIdAndUserId(keyId, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "API_KEY_NOT_FOUND", "API-ключ не найден"));
        if (key.getRevokedAt() == null) {
            key.setRevokedAt(Instant.now());
        }
    }

    /** Проверяет ключ и возвращает владельца. Вызывается интерсептором на каждый запрос. */
    @Transactional
    public Authenticated authenticate(String rawKey) {
        if (rawKey == null || !rawKey.startsWith(KEY_PREFIX)) {
            throw invalidKey();
        }

        SupplierApiKeyEntity key = keyRepo.findByKeyHash(Hashes.sha256(rawKey))
                .filter(k -> k.getRevokedAt() == null)
                .orElseThrow(SupplierApiKeyService::invalidKey);

        UserEntity user = key.getUser();
        if (user.getRole() != Role.SUPPLIER || user.getStatus() != UserStatus.ACTIVE) {
            throw invalidKey();
        }

        Instant now = Instant.now();
        if (key.getLastUsedAt() == null
                || key.getLastUsedAt().isBefore(now.minusSeconds(TOUCH_INTERVAL_SECONDS))) {
            key.setLastUsedAt(now);
        }
        return new Authenticated(user.getId(), key.getId(), user.getAccountId(), user.getOrgId());
    }

    private UserEntity supplier(UUID userId) {
        UserEntity user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        if (user.getRole() != Role.SUPPLIER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "API-ключи доступны только поставщикам");
        }
        return user;
    }

    private static void fill(SupplierApiKeyResponse response, SupplierApiKeyEntity key) {
        response.setId(key.getId());
        response.setName(key.getName());
        response.setCreatedAt(key.getCreatedAt());
        response.setLastUsedAt(key.getLastUsedAt());
    }

    private static ApiException invalidKey() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_API_KEY",
                "API-ключ недействителен или отозван");
    }
}
