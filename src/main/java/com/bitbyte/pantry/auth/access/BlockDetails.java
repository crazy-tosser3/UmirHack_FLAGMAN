package com.bitbyte.pantry.auth.access;

import java.time.Instant;
import java.util.UUID;

/**
 * Публичная часть причины блокировки. Не содержит внутренних заметок
 * поддержки и не раскрывает, существует ли аккаунт, до проверки пароля.
 */
public record BlockDetails(
        UUID accountId,
        UUID orgId,
        String reasonCode,
        Instant blockedAt,
        long statusVersion,
        String supportUrl,
        String deploymentMode,
        Instant checkedAt) {
}
