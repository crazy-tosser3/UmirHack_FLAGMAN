package com.bitbyte.pantry.tenant;

import java.util.UUID;

/**
 * Текущий ресторан (tenant) для запросов и фоновых задач.
 *
 * <p>В cloud-режиме tenant приходит из claim {@code rst} access-токена.
 * Self-hosted установка использует фиксированный локальный ресторан, поэтому
 * данные существующих инсталляций остаются на месте после миграции V8.
 */
public final class TenantContext {

    public static final UUID LOCAL_RESTAURANT_ID =
            UUID.fromString("00000000-0000-0000-0000-0000000000b1");

    private static final ThreadLocal<UUID> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static UUID current() {
        UUID value = CURRENT.get();
        return value != null ? value : LOCAL_RESTAURANT_ID;
    }

    /** Tenant, выбранный явно (null в self-hosted). */
    public static UUID requested() {
        return CURRENT.get();
    }

    public static void set(UUID restaurantId) {
        if (restaurantId == null || restaurantId.equals(LOCAL_RESTAURANT_ID)) {
            CURRENT.remove();
        } else {
            CURRENT.set(restaurantId);
        }
    }

    public static void clear() {
        CURRENT.remove();
    }

    public static boolean isLocal() {
        return LOCAL_RESTAURANT_ID.equals(current());
    }
}
