package com.klef.llmq.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSObject;
import com.nimbusds.jose.Payload;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

class JwtServiceTest {
    private static final String OLD_KEY = "unit-test-signing-key-with-at-least-thirty-two-bytes";
    private static final String NEW_KEY = "next-unit-test-signing-key-with-at-least-thirty-two-bytes";
    private final JwtService jwt = new JwtService(OLD_KEY, 15);

    @Test
    void createsAndParsesHs256TokenWithExistingClaims() {
        var claims = jwt.parse(jwt.createAccessToken("u1", "a@example.com", "ADMIN"));
        assertThat(claims.getSubject()).isEqualTo("u1");
        assertThat(claims.getClaimAsString("email")).isEqualTo("a@example.com");
        assertThat(claims.getClaimAsString("role")).isEqualTo("ADMIN");
        assertThat(claims.getIssuedAt()).isNotNull();
        assertThat(claims.getExpiresAt()).isAfter(Instant.now());
        assertThat(claims.getHeaders().get("alg")).isEqualTo("HS256");
    }

    @Test
    void rejectsTamperedSignature() {
        String token = jwt.createAccessToken("u1", "a@example.com", "ADMIN");
        String[] parts = token.split("\\.");
        parts[2] = (parts[2].charAt(0) == 'a' ? "b" : "a") + parts[2].substring(1);
        assertThatThrownBy(() -> jwt.parse(String.join(".", parts))).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsWrongSigningKey() {
        String token = jwt.createAccessToken("u1", "a@example.com", "ADMIN");
        assertThatThrownBy(() -> new JwtService(NEW_KEY, 15).parse(token)).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsExpiredToken() {
        String expired = expiredSigned(OLD_KEY);
        assertThatThrownBy(() -> jwt.parse(expired)).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsUnexpectedAlgorithmEvenWhenSignatureIsValid() {
        String hs384 = signed("a-48-byte-test-signing-key-used-for-hs384-security-test", MacAlgorithm.HS384,
            Instant.now().plusSeconds(300));
        assertThatThrownBy(() -> jwt.parse(hs384)).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsUnsignedAndEncryptedOrCompressedJweShapes() {
        String unsigned = "eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1MSJ9.";
        String compressedJwe = "eyJhbGciOiJSU0EtT0FFUCIsImVuYyI6IkEyNTZHQ00iLCJ6aXAiOiJERUYifQ.aQ.aQ.aQ.aQ";
        assertThatThrownBy(() -> jwt.parse(unsigned)).isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> jwt.parse(compressedJwe)).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsOversizedAndMalformedTokensBeforeParsing() {
        assertThatThrownBy(() -> jwt.parse("a".repeat(8193))).isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> jwt.parse("not.a.jwt.with.too.many.parts")).isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> jwt.parse("not-a-token")).isInstanceOf(JwtException.class);
    }

    @Test
    void acceptsPreviousKeyDuringRotationAndSignsOnlyWithCurrentKey() {
        String oldToken = new JwtService(OLD_KEY, 15).createAccessToken("u1", "a@example.com", "ADMIN");
        JwtService rotating = new JwtService(NEW_KEY, OLD_KEY, 15);
        assertThat(rotating.parse(oldToken).getSubject()).isEqualTo("u1");
        String newToken = rotating.createAccessToken("u1", "a@example.com", "ADMIN");
        assertThat(new JwtService(NEW_KEY, 15).parse(newToken).getSubject()).isEqualTo("u1");
        assertThatThrownBy(() -> new JwtService(OLD_KEY, 15).parse(newToken)).isInstanceOf(JwtException.class);
    }

    @Test
    void rejectsMissingShortPlaceholderAndBadPreviousKeys() {
        assertThatThrownBy(() -> new JwtService("", 15)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService("short", 15)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService("change-me-change-me-change-me-change-me", 15))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService(OLD_KEY, "short", 15)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new JwtService(OLD_KEY, 0)).isInstanceOf(IllegalArgumentException.class);
    }

    private static String signed(String secret, MacAlgorithm algorithm, Instant expiresAt) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        String jcaAlgorithm = algorithm == MacAlgorithm.HS384 ? "HmacSHA384" : "HmacSHA256";
        var key = new SecretKeySpec(bytes, jcaAlgorithm);
        var encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        Instant now = Instant.now().minusSeconds(5);
        var claims = JwtClaimsSet.builder().subject("u1").issuedAt(now).expiresAt(expiresAt).build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(algorithm).build(), claims)).getTokenValue();
    }

    private static String expiredSigned(String secret) {
        try {
            var claims = new JWTClaimsSet.Builder().subject("u1")
                .issueTime(java.util.Date.from(Instant.now().minusSeconds(600)))
                .expirationTime(java.util.Date.from(Instant.now().minusSeconds(120))).build();
            var jws = new JWSObject(new JWSHeader(JWSAlgorithm.HS256), new Payload(claims.toJSONObject()));
            jws.sign(new MACSigner(secret.getBytes(StandardCharsets.UTF_8)));
            return jws.serialize();
        } catch (com.nimbusds.jose.JOSEException e) {
            throw new IllegalStateException(e);
        }
    }
}
