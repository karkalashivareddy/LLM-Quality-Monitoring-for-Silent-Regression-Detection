package com.klef.llmq.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Keyed integrity for immutable execution evidence. */
@Service
public class SnapshotIntegrityService {
    private final byte[] key;

    public SnapshotIntegrityService(@Value("${app.crypto.master-key}") String masterKeyB64) {
        try {
            this.key = Base64.getDecoder().decode(masterKeyB64);
            if (key.length != 32) throw new IllegalStateException("Snapshot integrity key must be 32 bytes");
        } catch (IllegalArgumentException invalid) {
            throw new IllegalStateException("Snapshot integrity key must be valid base64", invalid);
        }
    }

    public String sign(String content) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(content.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Could not authenticate run snapshot", e);
        }
    }

    public boolean verify(String content, String signature) {
        if (signature == null) return false;
        return MessageDigest.isEqual(sign(content).getBytes(StandardCharsets.US_ASCII), signature.getBytes(StandardCharsets.US_ASCII));
    }
}
