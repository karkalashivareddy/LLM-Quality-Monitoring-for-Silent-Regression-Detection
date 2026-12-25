package com.klef.llmq.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.CompressionCodecs;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class JwtServiceTest {
    private final JwtService jwt = new JwtService("unit-test-signing-key-with-at-least-thirty-two-bytes", 15);

    @Test
    void createsAndParsesToken() {
        String token = jwt.createAccessToken("u1", "a@example.com", "ADMIN");
        Claims claims = jwt.parse(token);
        assertThat(claims.getSubject()).isEqualTo("u1");
        assertThat(claims.get("email", String.class)).isEqualTo("a@example.com");
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
    }

    @Test
    void rejectsTamperedToken() {
        String token = jwt.createAccessToken("u1", "a@example.com", "ADMIN");
        String bad = token.substring(0, token.length() - 2) + "aa";
        assertThatThrownBy(() -> jwt.parse(bad)).isInstanceOf(Exception.class);
    }

    @Test
    void rejectsCompressedSignedTokensBecauseTheApplicationDoesNotNeedJwtCompression() {
        var key = Keys.hmacShaKeyFor("unit-test-signing-key-with-at-least-thirty-two-bytes"
            .getBytes(StandardCharsets.UTF_8));
        String compressed = Jwts.builder().subject("u1").compressWith(CompressionCodecs.DEFLATE)
            .signWith(key).compact();

        assertThatThrownBy(() -> jwt.parse(compressed))
            .isInstanceOf(io.jsonwebtoken.UnsupportedJwtException.class);
    }

    @Test
    void rejectsMissingShortAndPlaceholderKeys() {
        assertThatThrownBy(() -> new JwtService("", 15)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService("short", 15)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService("change-me-change-me-change-me-change-me", 15))
            .isInstanceOf(IllegalArgumentException.class);
    }
}
