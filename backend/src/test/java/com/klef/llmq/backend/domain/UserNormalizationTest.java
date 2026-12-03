package com.klef.llmq.backend.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

class UserNormalizationTest {
    @Test
    void storesNormalizedEmailForUniqueLookup() {
        User user = new User("user-id", "  CaseSensitive@Example.COM  ", "hash",
            Role.VIEWER, UserStatus.ACTIVE, Instant.now());
        assertThat(user.getEmail()).isEqualTo("casesensitive@example.com");
        assertThat(user.getNormalizedEmail()).isEqualTo("casesensitive@example.com");
    }
}
