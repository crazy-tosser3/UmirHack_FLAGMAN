package com.bitbyte.pantry.catalog.dto;

import java.util.UUID;

import com.bitbyte.pantry.common.dto.PageResponse;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class IngredientPageResponse extends PageResponse<IngredientPageResponse.Item> {

    @Setter
    @Getter
    public static class Item {
        private UUID id;
        private String name;
        private String unit;
    }
}
