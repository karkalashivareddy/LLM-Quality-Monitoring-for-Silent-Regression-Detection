package com.klef.llmq.backend.crypto;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class EncryptionService {
    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH = 128;
    private static final int NONCE_LENGTH = 12;
    private static final int SALT_LENGTH = 16;
    private static final int PBKDF2_ITERATIONS = 100000;
    private static final int KEY_LENGTH = 256;

    private final String masterKeyB64;
    private SecretKey masterKey;

    public EncryptionService(@Value("${app.crypto.master-key}") String masterKeyB64) {
        if (masterKeyB64 == null || masterKeyB64.isBlank()) {
            throw new IllegalStateException("Master encryption key not configured");
        }
        this.masterKeyB64 = masterKeyB64;
    }

    @PostConstruct
    public void init() {
        byte[] masterKeyBytes = Base64.getDecoder().decode(masterKeyB64);
        if (masterKeyBytes.length != 32) {
            throw new IllegalStateException("Master key must be 32 bytes (256 bits) base64-encoded");
        }
        this.masterKey = new SecretKeySpec(masterKeyBytes, "AES");
    }

    public String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isBlank()) {
            return "";
        }
        try {
            byte[] salt = new byte[SALT_LENGTH];
            new SecureRandom().nextBytes(salt);

            SecretKey dataKey = deriveDataKey(salt);
            byte[] nonce = new byte[NONCE_LENGTH];
            new SecureRandom().nextBytes(nonce);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_LENGTH, nonce);
            cipher.init(Cipher.ENCRYPT_MODE, dataKey, spec);

            byte[] plaintextBytes = plaintext.getBytes(StandardCharsets.UTF_8);
            byte[] ciphertext = cipher.doFinal(plaintextBytes);

            ByteBuffer buffer = ByteBuffer.allocate(SALT_LENGTH + NONCE_LENGTH + ciphertext.length);
            buffer.put(salt);
            buffer.put(nonce);
            buffer.put(ciphertext);

            return Base64.getEncoder().encodeToString(buffer.array());
        } catch (Exception e) {
            throw new CryptoException("Encryption failed", e);
        }
    }

    public String decrypt(String ciphertextB64) {
        if (ciphertextB64 == null || ciphertextB64.isBlank()) {
            return "";
        }
        try {
            byte[] data = Base64.getDecoder().decode(ciphertextB64);
            if (data.length < SALT_LENGTH + NONCE_LENGTH + GCM_TAG_LENGTH / 8) {
                throw new CryptoException("Ciphertext too short");
            }

            ByteBuffer buffer = ByteBuffer.wrap(data);
            byte[] salt = new byte[SALT_LENGTH];
            buffer.get(salt);
            byte[] nonce = new byte[NONCE_LENGTH];
            buffer.get(nonce);
            byte[] ciphertext = new byte[buffer.remaining()];
            buffer.get(ciphertext);

            SecretKey dataKey = deriveDataKey(salt);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_LENGTH, nonce);
            cipher.init(Cipher.DECRYPT_MODE, dataKey, spec);

            byte[] plaintext = cipher.doFinal(ciphertext);
            return new String(plaintext, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new CryptoException("Decryption failed", e);
        }
    }

    private SecretKey deriveDataKey(byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(new String(Base64.getEncoder().encode(masterKey.getEncoded())).toCharArray(),
                salt, PBKDF2_ITERATIONS, KEY_LENGTH);
        SecretKeyFactory factory = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
        byte[] keyBytes = factory.generateSecret(spec).getEncoded();
        return new SecretKeySpec(keyBytes, "AES");
    }

    public static class CryptoException extends RuntimeException {
        public CryptoException(String message) { super(message); }
        public CryptoException(String message, Throwable cause) { super(message, cause); }
    }
}