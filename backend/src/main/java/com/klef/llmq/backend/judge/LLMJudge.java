package com.klef.llmq.backend.judge;

import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class LLMJudge implements Judge {
    private final LLMProvider provider;
    private static final Pattern SCORE_PATTERN = Pattern.compile("SCORE:\\s*([0-9.]+)");
    private static final Pattern RATIONALE_PATTERN = Pattern.compile("RATIONALE:\\s*(.+)");

    public LLMJudge(LLMProvider provider) {
        this.provider = provider;
    }

    @Override
    public String getName() { return "llm-judge:" + provider.getName(); }

    @Override
    public JudgeResult judge(JudgeInput input) {
        String prompt = buildPrompt(input);
        LLMRequest request = new LLMRequest(prompt, Map.of("temperature", 0.1, "max_tokens", 500), 500, 0.1);
        LLMResponse response = provider.complete(request);
        
        double score = extractScore(response.getContent());
        String rationale = extractRationale(response.getContent());
        
        return new JudgeResult(score, rationale, Map.of("raw_response", response.getContent()));
    }

    private String buildPrompt(JudgeInput input) {
        return """
            You are an impartial judge evaluating LLM output quality.
            
            PROMPT: %s
            EXPECTED OUTPUT: %s
            ACTUAL OUTPUT: %s
            RUBRIC: %s
            
            Score the output from 0.0 (completely wrong) to 1.0 (perfect).
            Respond ONLY in this format:
            SCORE: <number>
            RATIONALE: <brief explanation>
            """.formatted(
            input.prompt(),
            input.expectedOutput() != null ? input.expectedOutput() : "N/A",
            input.actualOutput() != null ? input.actualOutput() : "N/A",
            input.rubric() != null ? input.rubric() : "General quality and correctness"
        );
    }

    private double extractScore(String content) {
        Matcher m = SCORE_PATTERN.matcher(content);
        if (m.find()) {
            try {
                return Math.max(0.0, Math.min(1.0, Double.parseDouble(m.group(1))));
            } catch (NumberFormatException e) {
                return 0.5;
            }
        }
        return 0.5;
    }

    private String extractRationale(String content) {
        Matcher m = RATIONALE_PATTERN.matcher(content);
        if (m.find()) {
            return m.group(1).trim();
        }
        return content;
    }
}