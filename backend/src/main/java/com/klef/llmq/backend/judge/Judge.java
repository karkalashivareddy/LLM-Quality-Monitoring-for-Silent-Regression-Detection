package com.klef.llmq.backend.judge;

import java.util.Map;
import java.util.List;

public interface Judge {
    String getName();
    JudgeResult judge(JudgeRequest request);
    
    record JudgeRequest(
        String prompt,
        String actualOutput,
        String expectedOutput,
        String rubric,
        List<String> criteria,
        Map<String, Object> context
    ) {}
    
    record JudgeResult(
        double score,
        String reasoning,
        double confidence,
        Map<String, Object> metadata
    ) {
        public JudgeResult(double score, String reasoning, Map<String, Object> metadata) {
            this(score, reasoning, 1.0, metadata);
        }
    }
}