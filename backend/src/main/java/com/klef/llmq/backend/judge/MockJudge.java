package com.klef.llmq.backend.judge;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Random;

@Component
public class MockJudge implements Judge {
    private final Random rng = new Random();
    private double qualityBias = 0.0;

    @Override
    public String getName() { return "mock-judge"; }

    public void setQualityBias(double bias) { this.qualityBias = bias; }

    @Override
    public JudgeResult judge(JudgeRequest request) {
        double baseScore = 0.7 + qualityBias;
        double noise = (rng.nextDouble() - 0.5) * 0.2;
        double score = Math.max(0.0, Math.min(1.0, baseScore + noise));
        
        String rationale = qualityBias < 0 
            ? "Output shows degradation compared to expected quality"
            : "Output meets quality expectations";
            
        return new JudgeResult(score, rationale, 0.9, Map.of("bias", qualityBias));
    }
}