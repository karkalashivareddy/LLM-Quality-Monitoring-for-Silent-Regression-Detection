package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AuthServiceHashTest {
    @Test
    void hashesDeterministically() {
        String h1 = AuthService.hash("token-value");
        String h2 = AuthService.hash("token-value");
        String h3 = AuthService.hash("other");
        assertThat(h1).isEqualTo(h2).hasSize(64);
        assertThat(h3).isNotEqualTo(h1);
    }
}
