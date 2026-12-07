package com.bitbyte.pantry.common.util;

import java.util.Locale;

/**
 * Разбор enum-значений из query-параметров.
 *
 * <p>Пустая строка трактуется как «фильтр не задан» ({@code null}),
 * неизвестное значение — как ошибка валидации 400.
 */
public final class Enums {

    private Enums() {
    }

    public static <E extends Enum<E>> E parseOrNull(Class<E> type, String value, String message) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw Paging.validation(message);
        }
    }
}
