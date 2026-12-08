package com.bitbyte.pantry.common.idempotency;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class IdempotencyService {
    private static final int MAX_KEY_LENGTH = 200;

    private final IdempotencyKeyRepository repo;

    public Optional<UUID> findPrevious(String scope, String key, String requestHash) {
        if (key == null) {
            return Optional.empty();
        }
        if (key.isBlank() || key.length() > MAX_KEY_LENGTH) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "Idempotency-Key должен быть непустым и не длиннее " + MAX_KEY_LENGTH + " символов");
        }
        return repo.findById(storageId(scope, key)).map(saved -> {
            if (!saved.getRequestHash().equals(requestHash)) {
                throw new ApiException(HttpStatus.CONFLICT, "IDEMPOTENCY_KEY_REUSED",
                        "Ключ идемпотентности уже использован с другим телом запроса");
            }
            return saved.getResourceId();
        });
    }

    public void remember(String scope, String key, String requestHash, UUID resourceId) {
        if (key != null) {
            repo.save(new IdempotencyKeyEntity(storageId(scope, key), requestHash, resourceId));
        }
    }

    /** Ключ идемпотентности уникален в границах ресторана. */
    private static String storageId(String scope, String key) {
        return TenantContext.current() + ":" + scope + ":" + key;
    }
}
