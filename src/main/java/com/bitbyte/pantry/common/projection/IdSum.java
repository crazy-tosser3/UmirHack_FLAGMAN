package com.bitbyte.pantry.common.projection;

import java.math.BigDecimal;
import java.util.UUID;

public interface IdSum {
    UUID getId();

    BigDecimal getTotal();
}
