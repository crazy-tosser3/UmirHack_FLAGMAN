package com.bitbyte.pantry.catalog.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class DishPageResponse extends PageResponse<DishPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID id;
        private String name;
        @JsonProperty("isActive")
        private boolean active;
        private List<Ingredient> ingredients;
    }

    @Setter
    @Getter
    public static class Ingredient {
        private UUID ingredientId;
        private String ingredientName;
        private BigDecimal quantity;
        private String unit;
    }
}
