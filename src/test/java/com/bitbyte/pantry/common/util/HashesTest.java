package com.bitbyte.pantry.common.util;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;

class HashesTest {

    @Test
    void sha256MatchesKnownVector() {
        assertThat(Hashes.sha256(""))
                .isEqualTo("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
        assertThat(Hashes.sha256("pantry"))
                .hasSize(64)
                .isEqualTo(Hashes.sha256("pantry"));
    }
}
