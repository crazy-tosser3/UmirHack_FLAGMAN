package com.bitbyte.pantry.auth.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.bitbyte.pantry.auth.config.InviteProperties;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.util.Hashes;

import lombok.RequiredArgsConstructor;

/**
 * Ссылки-приглашения хранятся в Redis.
 *
 * <p>Ключ приглашения — SHA-256 от кода, поэтому сам код в Redis не попадает.
 * Потребление кода атомарно (Lua-скрипт): два параллельных запроса не смогут
 * использовать одноразовое приглашение дважды.
 */
@Service
@RequiredArgsConstructor
public class InviteService {

    private static final String INVITE_KEY = "auth:invite:";
    private static final String FIELD_ROLE = "role";
    private static final String FIELD_EXPIRES_AT = "expiresAt";
    private static final String FIELD_CLICKS = "clicks";

    private static final String CONSUME_SCRIPT = """
            local role = redis.call('HGET', KEYS[1], 'role')
            if not role then
                return nil
            end

            local expiresAt = tonumber(redis.call('HGET', KEYS[1], 'expiresAt'))
            if not expiresAt or expiresAt <= tonumber(ARGV[1]) then
                redis.call('DEL', KEYS[1])
                return nil
            end

            local clicks = tonumber(redis.call('HGET', KEYS[1], 'clicks'))
            if not clicks then
                return nil
            end

            if clicks > 0 then
                if clicks == 1 then
                    redis.call('DEL', KEYS[1])
                else
                    redis.call('HINCRBY', KEYS[1], 'clicks', -1)
                end
            end

            return role
            """;

    private static final DefaultRedisScript<String> CONSUME_REDIS_SCRIPT =
            new DefaultRedisScript<>(CONSUME_SCRIPT, String.class);

    private final StringRedisTemplate redis;
    private final InviteProperties properties;

    /** Созданное приглашение: код нужен для регистрации, ссылка — для отправки пользователю. */
    public record Invite(String code, String url, Instant expiresAt, int clicks) {
    }

    private record StoredInvite(String role, Instant expiresAt, int clicks) {
    }

    public Invite create(String role, Instant expiresAt, int clicks) {
        validate(role, expiresAt, clicks);

        String code = UUID.randomUUID().toString();
        Instant now = Instant.now();
        String key = key(code);

        redis.opsForHash().putAll(key, Map.of(
                FIELD_ROLE, role,
                FIELD_EXPIRES_AT, String.valueOf(expiresAt.toEpochMilli()),
                FIELD_CLICKS, String.valueOf(clicks)));
        redis.expire(key, Duration.between(now, expiresAt));

        return new Invite(code, inviteUrl(code), expiresAt, clicks);
    }

    public Optional<String> find(String code) {
        return read(code).map(StoredInvite::role);
    }

    public Optional<Instant> expiresAt(String code) {
        return read(code).map(StoredInvite::expiresAt);
    }

    public Optional<Integer> remainingClicks(String code) {
        return read(code).map(StoredInvite::clicks);
    }

    /** Атомарно проверяет и расходует одно использование приглашения. */
    public Optional<String> consume(String code) {
        if (isBlank(code)) {
            return Optional.empty();
        }
        String role = redis.execute(
                CONSUME_REDIS_SCRIPT,
                List.of(key(code)),
                String.valueOf(Instant.now().toEpochMilli()));
        return Optional.ofNullable(role);
    }

    public void revoke(String code) {
        if (!isBlank(code)) {
            redis.delete(key(code));
        }
    }

    private Optional<StoredInvite> read(String code) {
        if (isBlank(code)) {
            return Optional.empty();
        }
        String key = key(code);
        Map<Object, Object> data = redis.opsForHash().entries(key);
        if (data.isEmpty()) {
            return Optional.empty();
        }

        try {
            Instant expiresAt = Instant.ofEpochMilli(Long.parseLong(String.valueOf(data.get(FIELD_EXPIRES_AT))));
            if (!expiresAt.isAfter(Instant.now())) {
                redis.delete(key);
                return Optional.empty();
            }
            String role = String.valueOf(data.get(FIELD_ROLE));
            int clicks = Integer.parseInt(String.valueOf(data.get(FIELD_CLICKS)));
            return Optional.of(new StoredInvite(role, expiresAt, clicks));
        } catch (DataAccessException | NumberFormatException e) {
            return Optional.empty();
        }
    }

    private String key(String code) {
        return INVITE_KEY + Hashes.sha256(code);
    }

    private String inviteUrl(String code) {
        String encoded = URLEncoder.encode(code, StandardCharsets.UTF_8);
        String baseUrl = properties.baseUrl();
        if (baseUrl.contains("{code}")) {
            return baseUrl.replace("{code}", encoded);
        }
        return baseUrl + (baseUrl.contains("?") ? "&" : "?") + "code=" + encoded;
    }

    private static void validate(String role, Instant expiresAt, int clicks) {
        if (isBlank(role)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Роль приглашения не указана");
        }
        if (expiresAt == null || !expiresAt.isAfter(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Срок действия приглашения должен быть в будущем");
        }
        if (clicks < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Количество использований не может быть отрицательным");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
