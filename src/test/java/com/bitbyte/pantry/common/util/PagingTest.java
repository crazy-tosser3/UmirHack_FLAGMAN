package com.bitbyte.pantry.common.util;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import com.bitbyte.pantry.common.exception.ApiException;

class PagingTest {

    @Test
    void convertsOneBasedPageToSpringPageRequest() {
        var pageable = Paging.pageable(2, 10, Sort.by("name"));

        assertThat(pageable).isEqualTo(PageRequest.of(1, 10, Sort.by("name")));
    }

    @Test
    void rejectsInvalidPageAndLimit() {
        assertThatThrownBy(() -> Paging.pageable(0, 10, Sort.unsorted()))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Paging.pageable(1, 0, Sort.unsorted()))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> Paging.pageable(1, Paging.MAX_LIMIT + 1, Sort.unsorted()))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void slicesInMemoryList() {
        List<String> all = List.of("a", "b", "c", "d", "e");

        assertThat(Paging.slice(all, 2, 2)).containsExactly("c", "d");
        assertThat(Paging.slice(all, 10, 2)).isEmpty();
    }

    @Test
    void escapesLikeWildcards() {
        assertThat(Paging.likePattern(" 100%_test\\ ")).isEqualTo("%100\\%\\_test\\\\%");
    }

    @Test
    void rejectsInvertedTimeRange() {
        assertThatThrownBy(() -> Paging.checkRange(java.time.Instant.parse("2026-01-02T00:00:00Z"),
                java.time.Instant.parse("2026-01-01T00:00:00Z")))
                .isInstanceOf(ApiException.class);
    }
}
