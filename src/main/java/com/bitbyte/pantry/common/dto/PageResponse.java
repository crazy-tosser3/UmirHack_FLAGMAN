package com.bitbyte.pantry.common.dto;

import java.util.List;

import lombok.Getter;
import lombok.Setter;

/**
 * Базовый контракт постраничного ответа API.
 *
 * <p>Все постраничные ответы содержат одинаковые поля {@code items/page/limit/total},
 * поэтому их не нужно дублировать в каждом DTO.
 *
 * @param <T> тип элемента страницы
 */
@Getter
@Setter
public abstract class PageResponse<T> {
    private List<T> items;
    private int page;
    private int limit;
    private long total;
}
