package com.klef.llmq.backend.provider;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class MockProviderTest {
    private final MockProvider provider = new MockProvider();

    @Test
    void modelSnapshotCanSelectDeterministicNormalOrDegradedOutput() {
        LLMResponse normal = provider.complete(new LLMRequest("case", Map.of("mockDegraded", false), 100, 0.7));
        LLMResponse degraded = provider.complete(new LLMRequest("case", Map.of("mockDegraded", true), 100, 0.7));

        assertThat(normal.getContent()).contains("The answer is 42");
        assertThat(degraded.getContent()).contains("I don't know the answer");
    }

    @Test
    void degradedModeIsNotEnabledByOtherParameterTypes() {
        LLMResponse response = provider.complete(new LLMRequest("case", Map.of("mockDegraded", "true"), 100, 0.7));

        assertThat(response.getContent()).contains("The answer is 42");
    }
}
