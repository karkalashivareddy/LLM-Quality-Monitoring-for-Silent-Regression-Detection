package com.klef.llmq.backend.judge;

import java.util.Map;
import java.util.List;

public interface Judge {
    String getName();
    JudgeResult judge(JudgeInput input);
    
    record JudgeInput(
        String prompt,
        String actualOutput,
        String expectedOutput,
        String rubric,
        Map<String, Object> context
    ) {}
    
    record JudgeResult(
        double score,
        String rationale,
        Map<String, Object> details
    ) {}
}