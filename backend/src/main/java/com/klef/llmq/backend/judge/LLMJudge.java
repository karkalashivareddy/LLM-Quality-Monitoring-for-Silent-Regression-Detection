package com.klef.llmq.backend.judge;

import com.klef.llmq.backend.provider.LLMProvider;
import org.springframework.beans.factory.annotation.Qualifier;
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
    private static final Pattern CONFIDENCE_PATTERN = Pattern.compile("CONFIDENCE:\\s*([0-9.]+)");
    private static final Pattern RATIONALE_PATTERN = Pattern.compile("RATIONALE:\\s*(.+)", Pattern.DOTALL);

    public LLMJudge(@Qualifier("mockProvider") LLMProvider provider) {
        this.provider = provider;
    }

    @Override
    public String getName() { return "llm-judge:" + provider.getName(); }

    @Override
    public JudgeResult judge(JudgeRequest request) {
        String prompt = buildPrompt(request);
        String safePrompt = sanitize(prompt);
        LLMRequest llmRequest = new LLMRequest(safePrompt, Map.of("temperature", 0.0, "max_tokens", 500), 500, 0.0);
        LLMResponse response = provider.complete(llmRequest);

        String content = response.getContent() == null ? "" : response.getContent();
        double score = clamp01(extractDouble(SCORE_PATTERN, content, 0.5));
        double confidence = clamp01(extractDouble(CONFIDENCE_PATTERN, content, 0.7));
        String rationale = extractRationale(content);

        return new JudgeResult(score, rationale, confidence, Map.of("raw_response", content));
    }

    private String buildPrompt(JudgeRequest input) {
        return """
            You are an impartial judge evaluating LLM output quality.

            PROMPT: %s
            EXPECTED OUTPUT: %s
            ACTUAL OUTPUT: %s
            RUBRIC: %s

            Score the output from 0.0 (completely wrong) to 1.0 (perfect).
            Respond ONLY in this format:
            SCORE: <number>
            CONFIDENCE: <number>
            RATIONALE: <brief explanation>
            """.formatted(
            sanitize(input.prompt()),
            sanitize(input.expectedOutput() != null ? input.expectedOutput() : "N/A"),
            sanitize(input.actualOutput() != null ? input.actualOutput() : "N/A"),
            sanitize(input.rubric() != null ? input.rubric() : "General quality and correctness")
        );
    }

    private static String sanitize(String s) {
        if (s == null) return "";
        return s.replace("\r", " ").replace("\n", " ").trim();
    }

    private static double extractDouble(Pattern pattern, String content, double defaultValue) {
        Matcher m = pattern.matcher(content);
        if (m.find()) {
            try {
                return Double.parseDouble(m.group(1).trim());
            } catch (NumberFormatException e) {
                return defaultValue;
            }
        }
        return defaultValue;
    }

    private static double clamp01(double v) {
        return Math.max(0.0, Math.min(1.0, v));
    }

    private static String extractRationale(String content) {
        Matcher m = RATIONALE_PATTERN.matcher(content);
        if (m.find()) {
            return m.group(1).trim();
        }
        return content == null ? "" : content.trim();
    }
}