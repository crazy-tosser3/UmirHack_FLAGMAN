package com.bitbyte.pantry.inventory.projection;

import java.math.BigDecimal;
import java.util.UUID;

public interface WriteOffRow {
    UUID getIngredientId();

    String getIngredientName();

    String getUnit();

    BigDecimal getQuantity();

    long getBatchesCount();
}
