package com.klef.llmq.backend.crypto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class EncryptionServiceTest {
    private String validKey() { return Base64.getEncoder().encodeToString(new byte[32]); }

    @Test
    void encryptsWithRandomizedCiphertextAndDecryptsCredential() {
        EncryptionService service = new EncryptionService(validKey());

        String first = service.encrypt("provider-secret");
        String second = service.encrypt("provider-secret");

        assertThat(first).isNotEqualTo(second).doesNotContain("provider-secret");
        assertThat(service.decrypt(first)).isEqualTo("provider-secret");
    }

    @Test
    void blankValuesRemainEmptyAndTamperingFailsClosed() {
        EncryptionService service = new EncryptionService(validKey());
        assertThat(service.encrypt(" ")).isEmpty();
        assertThat(service.decrypt(null)).isEmpty();

        String ciphertext = service.encrypt("credential");
        byte[] bytes = Base64.getDecoder().decode(ciphertext.substring(ciphertext.indexOf(':', 3) + 1));
        bytes[bytes.length - 1] ^= 0x01;
        String tampered = "v2:primary:" + Base64.getEncoder().encodeToString(bytes);
        assertThatThrownBy(() -> service.decrypt(tampered)).isInstanceOf(EncryptionService.CryptoException.class);
    }

    @Test
    void refusesMissingOrInvalidMasterKeys() {
        assertThatThrownBy(() -> new EncryptionService(" ")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new EncryptionService(Base64.getEncoder().encodeToString(new byte[16])))
            .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void decryptsPreviousVersionAndReencryptsWithCurrentKeyId() {
        String oldKey = validKey();
        String newKey = Base64.getEncoder().encodeToString(new byte[] {1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0});
        EncryptionService oldService = new EncryptionService(oldKey);
        String previous = oldService.encrypt("credential");
        EncryptionService rotated = new EncryptionService(newKey, "key-2026", "primary=" + oldKey, oldKey);
        assertThat(rotated.decrypt(previous)).isEqualTo("credential");
        assertThat(rotated.needsRotation(previous)).isTrue();
        String current = rotated.encrypt(rotated.decrypt(previous));
        assertThat(current).startsWith("v2:key-2026:");
        assertThat(rotated.decrypt(current)).isEqualTo("credential");
        assertThat(rotated.needsRotation(current)).isFalse();
    }
}
