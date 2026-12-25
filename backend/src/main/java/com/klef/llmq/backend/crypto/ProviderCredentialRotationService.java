package com.klef.llmq.backend.crypto;

import com.klef.llmq.backend.domain.ModelConfig;
import java.time.Instant;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

/** Re-encrypts stored provider credentials while retaining project scoped compare-and-set updates. */
@Service
public class ProviderCredentialRotationService {
    private final MongoTemplate mongo;
    private final EncryptionService encryption;

    public ProviderCredentialRotationService(MongoTemplate mongo, EncryptionService encryption) {
        this.mongo = mongo; this.encryption = encryption;
    }

    public int rotateAll() {
        int changed = 0;
        for (String projectId : mongo.getCollection("model_configs").distinct("projectId", String.class)) {
            Query query = Query.query(Criteria.where("projectId").is(projectId).and("encryptedApiKey").ne(null))
                .cursorBatchSize(200);
            try (var records = mongo.stream(query, Document.class, "model_configs")) {
                var iterator = records.iterator();
                while (iterator.hasNext()) {
                    Document record = iterator.next();
                    String oldCiphertext = record.getString("encryptedApiKey");
                    if (!encryption.needsRotation(oldCiphertext)) continue;
                    String rotated = encryption.encrypt(encryption.decrypt(oldCiphertext));
                    Query compareAndSet = Query.query(Criteria.where("_id").is(record.get("_id"))
                        .and("projectId").is(projectId).and("encryptedApiKey").is(oldCiphertext));
                    changed += (int) mongo.updateFirst(compareAndSet,
                        new Update().set("encryptedApiKey", rotated).set("updatedAt", Instant.now()), ModelConfig.class).getModifiedCount();
                }
            }
        }
        return changed;
    }
}
