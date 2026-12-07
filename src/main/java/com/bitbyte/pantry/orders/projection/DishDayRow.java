package com.bitbyte.pantry.orders.projection;

import java.util.UUID;

public interface DishDayRow {
    UUID getDishId();

    String getDishName();

    long getPortions();

    long getOrders();
}
