package com.klef.llmq.backend.crypto;

import static org.assertj.core.api.Assertions.assertThat;
import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.MongoTemplate;

class ProviderCredentialRotationIntegrationTest extends AbstractIntegrationTest {
    @Autowired MongoTemplate mongo;

    @Test void rotationUpdatesOnlyVersionedEncryptedValuesWithProjectScopedCompareAndSet() {
        String oldKey = Base64.getEncoder().encodeToString(new byte[32]);
        byte[] newBytes = new byte[32]; newBytes[0] = 9;
        String newKey = Base64.getEncoder().encodeToString(newBytes);
        EncryptionService oldCrypto = new EncryptionService(oldKey);
        String projectId = "rotation-project-" + UUID.randomUUID();
        String modelId = UUID.randomUUID().toString();
        mongo.save(new ModelConfig(modelId, projectId, "fixture model", "openai", "fixture",
            Map.of(), oldCrypto.encrypt("synthetic-provider-key"), Instant.now()));

        EncryptionService rotatedCrypto = new EncryptionService(newKey, "key-2026", "primary=" + oldKey, oldKey);
        int changed = new ProviderCredentialRotationService(mongo, rotatedCrypto).rotateAll();

        ModelConfig migrated = mongo.findById(modelId, ModelConfig.class);
        assertThat(changed).isGreaterThanOrEqualTo(1);
        assertThat(migrated.getEncryptedApiKey()).startsWith("v2:key-2026:");
        assertThat(rotatedCrypto.decrypt(migrated.getEncryptedApiKey())).isEqualTo("synthetic-provider-key");
        assertThat(migrated.getProjectId()).isEqualTo(projectId);
    }
}
