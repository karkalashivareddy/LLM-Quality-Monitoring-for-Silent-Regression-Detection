package com.klef.llmq.backend.crypto;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Explicitly enabled one-shot migration; never reads or logs plaintext credentials. */
@Component
public class ProviderCredentialRotationRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(ProviderCredentialRotationRunner.class);
    private final ProviderCredentialRotationService rotation;
    private final boolean enabled;
    public ProviderCredentialRotationRunner(ProviderCredentialRotationService rotation,
                                             @Value("${app.crypto.rotate-on-startup:false}") boolean enabled) {
        this.rotation = rotation; this.enabled = enabled;
    }
    @Override public void run(ApplicationArguments args) {
        if (!enabled) return;
        int updated = rotation.rotateAll();
        log.info("Provider credential key rotation completed; records updated={}", updated);
    }
}
