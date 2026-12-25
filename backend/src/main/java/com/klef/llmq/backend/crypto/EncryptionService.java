package com.klef.llmq.backend.crypto;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** AES-GCM envelope encryption with key identifiers and decrypt-only rollover keys. */
@Service
public class EncryptionService {
    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int TAG_BITS = 128, NONCE_BYTES = 12, SALT_BYTES = 16, KDF_ITERATIONS = 100_000;
    private final String currentKeyId;
    private final Map<String, byte[]> keys;
    private final byte[] legacyKey;
    private final SecureRandom random = new SecureRandom();

    @org.springframework.beans.factory.annotation.Autowired
    public EncryptionService(@Value("${app.crypto.master-key}") String currentKey,
                             @Value("${app.crypto.current-key-id:primary}") String currentKeyId,
                             @Value("${app.crypto.previous-keys:}") String previousKeys,
                             @Value("${app.crypto.legacy-key:${app.crypto.master-key}}") String legacyKey) {
        if (currentKey == null || currentKey.isBlank() || currentKeyId == null || !currentKeyId.matches("[A-Za-z0-9_-]{1,40}"))
            throw new IllegalStateException("Current encryption key and valid key id are required");
        this.currentKeyId = currentKeyId;
        Map<String, byte[]> parsed = new LinkedHashMap<>();
        byte[] current = decodeKey(currentKey);
        parsed.put(currentKeyId, current);
        if (previousKeys != null && !previousKeys.isBlank()) {
            for (String pair : previousKeys.split(";")) {
                int equals = pair.indexOf('=');
                if (equals <= 0) throw new IllegalStateException("Previous keys must use keyId=base64; format");
                String id = pair.substring(0, equals).trim();
                if (!id.matches("[A-Za-z0-9_-]{1,40}") || parsed.putIfAbsent(id, decodeKey(pair.substring(equals + 1).trim())) != null)
                    throw new IllegalStateException("Invalid or duplicate previous encryption key id");
            }
        }
        this.keys = Map.copyOf(parsed);
        this.legacyKey = decodeKey(legacyKey);
    }

    /** Compatibility constructor for tests and local callers using one key. */
    public EncryptionService(String masterKeyB64) { this(masterKeyB64, "primary", "", masterKeyB64); }

    public String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isBlank()) return "";
        return "v2:" + currentKeyId + ':' + encryptBytes(plaintext, keys.get(currentKeyId));
    }

    public String decrypt(String envelope) {
        if (envelope == null || envelope.isBlank()) return "";
        try {
            if (envelope.startsWith("v2:")) {
                int delimiter = envelope.indexOf(':', 3);
                if (delimiter < 0) throw new CryptoException("Malformed encrypted value");
                String keyId = envelope.substring(3, delimiter);
                byte[] key = keys.get(keyId);
                if (key == null) throw new CryptoException("Encryption key id is unavailable");
                return decryptBytes(envelope.substring(delimiter + 1), key);
            }
            return decryptBytes(envelope, legacyKey);
        } catch (CryptoException e) { throw e; }
        catch (Exception e) { throw new CryptoException("Decryption failed", e); }
    }

    public boolean needsRotation(String envelope) {
        return envelope != null && !envelope.isBlank() && !envelope.startsWith("v2:" + currentKeyId + ':');
    }

    private String encryptBytes(String plaintext, byte[] master) {
        try {
            byte[] salt = new byte[SALT_BYTES], nonce = new byte[NONCE_BYTES]; random.nextBytes(salt); random.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, derive(master, salt), new GCMParameterSpec(TAG_BITS, nonce));
            byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            ByteBuffer buffer = ByteBuffer.allocate(SALT_BYTES + NONCE_BYTES + ciphertext.length);
            buffer.put(salt).put(nonce).put(ciphertext);
            return Base64.getEncoder().encodeToString(buffer.array());
        } catch (Exception e) { throw new CryptoException("Encryption failed", e); }
    }

    private String decryptBytes(String encrypted, byte[] master) {
        try {
            byte[] data = Base64.getDecoder().decode(encrypted);
            if (data.length < SALT_BYTES + NONCE_BYTES + TAG_BITS / 8) throw new CryptoException("Ciphertext too short");
            ByteBuffer buffer = ByteBuffer.wrap(data);
            byte[] salt = new byte[SALT_BYTES], nonce = new byte[NONCE_BYTES]; buffer.get(salt).get(nonce);
            byte[] ciphertext = new byte[buffer.remaining()]; buffer.get(ciphertext);
            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, derive(master, salt), new GCMParameterSpec(TAG_BITS, nonce));
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (CryptoException e) { throw e; }
        catch (Exception e) { throw new CryptoException("Decryption failed", e); }
    }

    private static SecretKey derive(byte[] master, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(new String(Base64.getEncoder().encode(master), StandardCharsets.US_ASCII).toCharArray(),
            salt, KDF_ITERATIONS, 256);
        byte[] dataKey = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        spec.clearPassword();
        return new SecretKeySpec(dataKey, "AES");
    }

    private static byte[] decodeKey(String encoded) {
        try {
            byte[] bytes = Base64.getDecoder().decode(encoded);
            if (bytes.length != 32) throw new IllegalStateException("Master key must be 32 bytes (256 bits) base64-encoded");
            return bytes;
        } catch (IllegalArgumentException e) { throw new IllegalStateException("Encryption key must be base64 encoded", e); }
    }

    public static class CryptoException extends RuntimeException {
        public CryptoException(String message) { super(message); }
        public CryptoException(String message, Throwable cause) { super(message, cause); }
    }
}
