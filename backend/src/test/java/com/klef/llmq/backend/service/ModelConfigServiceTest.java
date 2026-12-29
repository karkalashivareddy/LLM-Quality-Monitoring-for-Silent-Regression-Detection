package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.crypto.EncryptionService;
import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.repository.ModelConfigRepository;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ModelConfigServiceTest {
    private ModelConfigRepository models;
    private EncryptionService encryption;
    private ModelConfigService service;

    @BeforeEach
    void setUp() {
        models = mock(ModelConfigRepository.class);
        encryption = mock(EncryptionService.class);
        service = new ModelConfigService(models, encryption);
        when(models.save(any(ModelConfig.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void encryptsSubmittedKeyBeforePersistence() {
        when(encryption.encrypt("plain-key")).thenReturn("ciphertext");

        ModelConfig saved = service.create("project-1", " model ", "openai", "gpt-test", Map.of(), "plain-key");

        assertThat(saved.getName()).isEqualTo("model");
        assertThat(saved.getEncryptedApiKey()).isEqualTo("ciphertext");
        verify(encryption).encrypt("plain-key");
    }

    @Test
    void updateWithoutNewKeyPreservesExistingCiphertext() {
        ModelConfig existing = new ModelConfig("model-1", "project-1", "old", "openai", "gpt-old",
                Map.of(), "already-encrypted", Instant.now());
        when(models.findById("model-1")).thenReturn(Optional.of(existing));

        ModelConfig updated = service.update("project-1", "model-1", "new", "openai", "gpt-new", Map.of(), " ");

        assertThat(updated.getEncryptedApiKey()).isEqualTo("already-encrypted");
        verify(encryption, never()).encrypt(any());
    }

    @Test
    void rejectsUnrecognizedParametersThatCouldCarryCredentials() {
        assertThatThrownBy(() -> service.create("project-1", "model", "openai", "gpt-test",
                Map.of("apiKey", "plaintext-secret"), "plain-key"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Unsupported model parameter");
        verify(models, never()).save(any());
    }

    @Test
    void permitsBooleanMockScenarioOnlyForMockProvider() {
        ModelConfig saved = service.create("project-1", "degraded fixture", "mock", "mock-model",
                Map.of("mockDegraded", true), null);

        assertThat(saved.getParameters()).containsEntry("mockDegraded", true);
        assertThatThrownBy(() -> service.create("project-1", "external", "openai", "gpt-test",
                Map.of("mockDegraded", true), null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("only as a boolean for the mock provider");
    }
}
