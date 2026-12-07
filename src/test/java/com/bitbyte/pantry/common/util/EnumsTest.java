package com.bitbyte.pantry.common.util;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import org.junit.jupiter.api.Test;

import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.orders.model.OrderStatus;

class EnumsTest {

    @Test
    void parsesCaseInsensitiveValue() {
        assertThat(Enums.parseOrNull(OrderStatus.class, " confirmed ", "bad"))
                .isEqualTo(OrderStatus.CONFIRMED);
    }

    @Test
    void returnsNullForBlankFilter() {
        assertThat(Enums.parseOrNull(OrderStatus.class, "  ", "bad")).isNull();
        assertThat(Enums.parseOrNull(OrderStatus.class, null, "bad")).isNull();
    }

    @Test
    void rejectsUnknownValueAsValidationError() {
        assertThatThrownBy(() -> Enums.parseOrNull(OrderStatus.class, "unknown", "bad status"))
                .isInstanceOf(ApiException.class)
                .hasMessage("bad status");
    }
}
