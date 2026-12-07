package com.bitbyte.pantry.inventory.projection;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public interface IngredientStockRow {
    UUID getId();

    BigDecimal getUsable();

    BigDecimal getExpired();

    Instant getNearestExpiryAt();
}
