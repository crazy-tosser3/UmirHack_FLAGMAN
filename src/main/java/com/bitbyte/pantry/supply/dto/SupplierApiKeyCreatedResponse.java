package com.bitbyte.pantry.supply.dto;

import lombok.Getter;
import lombok.Setter;

/**
 * Ответ на создание ключа. Сам ключ возвращается только один раз — в открытом виде
 * он нигде не хранится.
 */
@Setter
@Getter
public class SupplierApiKeyCreatedResponse extends SupplierApiKeyResponse {
    private String apiKey;
}
