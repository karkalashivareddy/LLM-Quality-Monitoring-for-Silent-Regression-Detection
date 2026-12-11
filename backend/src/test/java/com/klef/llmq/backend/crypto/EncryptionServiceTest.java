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
        service.init();

        String first = service.encrypt("provider-secret");
        String second = service.encrypt("provider-secret");

        assertThat(first).isNotEqualTo(second).doesNotContain("provider-secret");
        assertThat(service.decrypt(first)).isEqualTo("provider-secret");
    }

    @Test
    void blankValuesRemainEmptyAndTamperingFailsClosed() {
        EncryptionService service = new EncryptionService(validKey());
        service.init();
        assertThat(service.encrypt(" ")).isEmpty();
        assertThat(service.decrypt(null)).isEmpty();

        String ciphertext = service.encrypt("credential");
        byte[] bytes = Base64.getDecoder().decode(ciphertext);
        bytes[bytes.length - 1] ^= 0x01;
        String tampered = Base64.getEncoder().encodeToString(bytes);
        assertThatThrownBy(() -> service.decrypt(tampered)).isInstanceOf(EncryptionService.CryptoException.class);
    }

    @Test
    void refusesMissingOrInvalidMasterKeys() {
        assertThatThrownBy(() -> new EncryptionService(" ")).isInstanceOf(IllegalStateException.class);
        EncryptionService invalid = new EncryptionService(Base64.getEncoder().encodeToString(new byte[16]));
        assertThatThrownBy(invalid::init).isInstanceOf(IllegalStateException.class);
    }
}
