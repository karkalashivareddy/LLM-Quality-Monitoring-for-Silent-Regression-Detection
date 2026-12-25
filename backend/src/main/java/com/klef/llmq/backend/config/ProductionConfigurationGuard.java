package com.klef.llmq.backend.config;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.beans.factory.InitializingBean;

/** Refuses an incomplete production profile without exposing secret values. */
@Configuration
@Profile("prod")
public class ProductionConfigurationGuard implements InitializingBean {
    private final Environment environment;
    public ProductionConfigurationGuard(Environment environment) { this.environment = environment; }
    @Override public void afterPropertiesSet() {
        requireAtLeast("app.security.jwt-secret", 32);
        requireAtLeast("app.security.login.hmac-secret", 32);
        requireAtLeast("app.security.rate-limit.hmac-secret", 32);
        requireDecodedKey("app.crypto.master-key");
        String origins = environment.getProperty("app.security.cors-allowed-origins", "").trim();
        if (origins.isBlank() || origins.contains("localhost") || origins.contains("127.0.0.1"))
            throw new IllegalStateException("Production CORS origins must be explicitly configured");
        if (!environment.getProperty("app.security.cookie-secure", Boolean.class, true))
            throw new IllegalStateException("Secure cookies are required in production");
    }
    private void requireAtLeast(String key, int length) {
        String value = environment.getProperty(key, "");
        if (value.getBytes(StandardCharsets.UTF_8).length < length) throw new IllegalStateException("Production secret is missing or too short: " + key);
    }
    private void requireDecodedKey(String key) {
        try { if (Base64.getDecoder().decode(environment.getProperty(key, "")).length != 32) throw new IllegalArgumentException(); }
        catch (IllegalArgumentException ex) { throw new IllegalStateException("Production AES key must be 32-byte base64: " + key); }
    }
}
