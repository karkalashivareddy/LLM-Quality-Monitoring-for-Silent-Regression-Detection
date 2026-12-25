package com.klef.llmq.backend.security;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Locale;
import java.util.ArrayList;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.jwt.JwsHeader;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private static final int MAX_TOKEN_LENGTH = 8192;
    private final JwtEncoder currentEncoder;
    private final List<JwtDecoder> decoders;
    private final long accessTokenMinutes;

    @Autowired
    public JwtService(@Value("${app.security.jwt-secret}") String secret,
                      @Value("${app.security.jwt-previous-secret:}") String previousSecret,
                      @Value("${app.security.access-token-minutes}") long accessTokenMinutes) {
        SecretKey currentKey = signingKey(secret, "JWT_SECRET");
        this.currentEncoder = new NimbusJwtEncoder(new ImmutableSecret<>(currentKey));
        this.decoders = new ArrayList<>();
        decoders.add(NimbusJwtDecoder.withSecretKey(currentKey).macAlgorithm(MacAlgorithm.HS256).build());
        if (previousSecret != null && !previousSecret.isBlank()) {
            SecretKey previousKey = signingKey(previousSecret, "JWT_PREVIOUS_SECRET");
            decoders.add(NimbusJwtDecoder.withSecretKey(previousKey).macAlgorithm(MacAlgorithm.HS256).build());
        }
        if (accessTokenMinutes < 1) throw new IllegalArgumentException("Access token lifetime must be positive");
        this.accessTokenMinutes = accessTokenMinutes;
    }

    public JwtService(String secret, long accessTokenMinutes) {
        this(secret, "", accessTokenMinutes);
    }

    private static SecretKey signingKey(String secret, String name) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32 || isPlaceholder(secret)) {
            throw new IllegalArgumentException(name + " must be a non-placeholder value of at least 32 bytes");
        }
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    private static boolean isPlaceholder(String secret) {
        String normalized = secret.toLowerCase(Locale.ROOT);
        return normalized.contains("change-me") || normalized.contains("changeme")
            || normalized.contains("placeholder") || normalized.contains("dev-only");
    }

    public String createAccessToken(String userId, String email, String role) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .subject(userId).claim("email", email).claim("role", role)
            .issuedAt(now).expiresAt(now.plusSeconds(accessTokenMinutes * 60)).build();
        return currentEncoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    public Jwt parse(String token) {
        if (token == null || token.length() > MAX_TOKEN_LENGTH || token.chars().filter(ch -> ch == '.').count() != 2) {
            throw new JwtException("Invalid bearer token");
        }
        JwtException rejected = null;
        for (JwtDecoder decoder : decoders) {
            try {
                return decoder.decode(token);
            } catch (JwtException e) {
                rejected = e;
            }
        }
        throw rejected == null ? new JwtException("Invalid bearer token") : rejected;
    }
}

