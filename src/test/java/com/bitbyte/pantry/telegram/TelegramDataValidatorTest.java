package com.bitbyte.pantry.telegram;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;

import com.bitbyte.pantry.telegram.dto.TelegramAuthRequest;
import com.bitbyte.pantry.telegram.util.TelegramDataValidator;

class TelegramDataValidatorTest {

    private static final String BOT_TOKEN = "123456:test-bot-token";

    @Test
    void acceptsDataSignedWithBotToken() throws Exception {
        TelegramAuthRequest dto = dto();
        dto.setHash(TelegramDataValidator.sign(dto, BOT_TOKEN));

        assertThat(TelegramDataValidator.isValid(dto, BOT_TOKEN)).isTrue();
    }

    @Test
    void rejectsWrongSignatureAndIncompleteData() throws Exception {
        TelegramAuthRequest dto = dto();
        dto.setHash(TelegramDataValidator.sign(dto, "other-token"));

        assertThat(TelegramDataValidator.isValid(dto, BOT_TOKEN)).isFalse();
        assertThat(TelegramDataValidator.isValid(new TelegramAuthRequest(), BOT_TOKEN)).isFalse();
    }

    private static TelegramAuthRequest dto() {
        TelegramAuthRequest dto = new TelegramAuthRequest();
        dto.setId(42L);
        dto.setAuth_date(1_700_000_000L);
        dto.setFirst_name("Иван");
        dto.setUsername("ivan");
        return dto;
    }
}
