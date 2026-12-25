package com.klef.llmq.backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey key;
    private final long accessTokenMinutes;

    public JwtService(@Value("${app.security.jwt-secret}") String secret,
                      @Value("${app.security.access-token-minutes}") long accessTokenMinutes) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32 || isPlaceholder(secret)) {
            throw new IllegalArgumentException("JWT_SECRET must be a non-placeholder value of at least 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenMinutes = accessTokenMinutes;
    }

    private static boolean isPlaceholder(String secret) {
        String normalized = secret.toLowerCase(Locale.ROOT);
        return normalized.contains("change-me") || normalized.contains("changeme")
            || normalized.contains("placeholder") || normalized.contains("dev-only");
    }

    public String createAccessToken(String userId, String email, String role) {
        Instant now = Instant.now();
        return Jwts.builder()
            .subject(userId)
            .claim("email", email)
            .claim("role", role)
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plusSeconds(accessTokenMinutes * 60)))
            .signWith(key)
            .compact();
    }

    public Claims parse(String token) {
        return Jwts.parser().verifyWith(key).zip().clear().and().build()
            .parseSignedClaims(token).getPayload();
    }
}

