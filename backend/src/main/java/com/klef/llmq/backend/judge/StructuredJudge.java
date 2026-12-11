package com.klef.llmq.backend.judge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.provider.LLMProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.List;
import java.util.Random;
import java.util.regex.Pattern;

@Component
public class StructuredJudge implements Judge {
    private final LLMProvider provider;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Random rng = new Random();
    private static final int MAX_RETRIES = 3;
    private static final Pattern JSON_BLOCK_PATTERN = Pattern.compile("\\{.*\\}", Pattern.DOTALL);

    private static final String JUDGE_SCHEMA = """
        {
          "type": "object",
          "properties": {
            "score": {"type": "number", "minimum": 0.0, "maximum": 1.0},
            "confidence": {"type": "number", "minimum": 0.0, "maximum": 1.0},
            "reasoning": {"type": "string", "minLength": 1}
          },
          "required": ["score", "confidence", "reasoning"],
          "additionalProperties": false
        }
        """;

    private static final String PAIRWISE_SCHEMA = """
        {
          "type": "object",
          "properties": {
            "winner": {"type": "string", "enum": ["A", "B"]},
            "confidence": {"type": "number", "minimum": 0.0, "maximum": 1.0},
            "reasoning": {"type": "string", "minLength": 1}
          },
          "required": ["winner", "confidence", "reasoning"],
          "additionalProperties": false
        }
        """;

    public StructuredJudge(@Qualifier("mockProvider") LLMProvider provider) {
        this.provider = provider;
    }

    @Override
    public String getName() { return "structured-judge:" + provider.getName(); }

    @Override
    public JudgeResult judge(JudgeRequest request) {
        String prompt = buildStructuredPrompt(request);
        String schema = JUDGE_SCHEMA;

        for (int attempt = 0; attempt < MAX_RETRIES; attempt++) {
            LLMRequest llmRequest = new LLMRequest(prompt, Map.of(
                "temperature", 0.0,
                "max_tokens", 500,
                "response_format", Map.of("type", "json_object")
            ), 500, 0.0);

            LLMResponse response = provider.complete(llmRequest);
            JudgeResult result = parseAndValidate(response.getContent(), schema, false);
            if (result != null) {
                return result;
            }
        }

        throw new JudgeException("Failed to get valid structured output after " + MAX_RETRIES + " attempts");
    }

    public JudgeResult judgePair(JudgeRequest requestA, JudgeRequest requestB) {
        boolean swap = rng.nextBoolean();
        JudgeRequest first = swap ? requestB : requestA;
        JudgeRequest second = swap ? requestA : requestB;

        String prompt = buildPairwiseStructuredPrompt(first, second);
        String schema = PAIRWISE_SCHEMA;

        for (int attempt = 0; attempt < MAX_RETRIES; attempt++) {
            LLMRequest llmRequest = new LLMRequest(prompt, Map.of(
                "temperature", 0.0,
                "max_tokens", 500,
                "response_format", Map.of("type", "json_object")
            ), 500, 0.0);

            LLMResponse response = provider.complete(llmRequest);
            JudgeResult result = parseAndValidate(response.getContent(), schema, true);
            if (result != null) {
                boolean firstWins = "A".equals(result.metadata().get("winner"));
                double score = (swap ? !firstWins : firstWins) ? 1.0 : 0.0;
                return new JudgeResult(
                    score,
                    result.reasoning(),
                    result.confidence(),
                    Map.of("winner", result.metadata().get("winner"), "swapped", swap)
                );
            }
        }

        throw new JudgeException("Failed to get valid pairwise structured output after " + MAX_RETRIES + " attempts");
    }

    private String buildStructuredPrompt(JudgeRequest request) {
        StringBuilder criteriaText = new StringBuilder();
        if (request.criteria() != null && !request.criteria().isEmpty()) {
            criteriaText.append("\nEVALUATION CRITERIA:\n");
            for (int i = 0; i < request.criteria().size(); i++) {
                criteriaText.append(i + 1).append(". ").append(sanitize(request.criteria().get(i))).append("\n");
            }
        }

        return """
            You are an impartial judge evaluating LLM output quality. Output ONLY valid JSON matching the schema.

            PROMPT: %s
            EXPECTED OUTPUT: %s
            ACTUAL OUTPUT: %s
            RUBRIC: %s
            %s

            Score the output from 0.0 (completely wrong) to 1.0 (perfect).
            Provide your confidence in the score from 0.0 (uncertain) to 1.0 (certain).
            Output format: {"score": <number>, "confidence": <number>, "reasoning": "<string>"}
            """.formatted(
            sanitize(request.prompt()),
            sanitize(request.expectedOutput() != null ? request.expectedOutput() : "N/A"),
            sanitize(request.actualOutput() != null ? request.actualOutput() : "N/A"),
            sanitize(request.rubric() != null ? request.rubric() : "General quality and correctness"),
            criteriaText.toString()
        );
    }

    private String buildPairwiseStructuredPrompt(JudgeRequest a, JudgeRequest b) {
        StringBuilder criteriaText = new StringBuilder();
        if (a.criteria() != null && !a.criteria().isEmpty()) {
            criteriaText.append("\nEVALUATION CRITERIA:\n");
            for (int i = 0; i < a.criteria().size(); i++) {
                criteriaText.append(i + 1).append(". ").append(sanitize(a.criteria().get(i))).append("\n");
            }
        }

        return """
            You are an impartial judge comparing two LLM outputs for the same prompt. Output ONLY valid JSON matching the schema.

            PROMPT: %s

            OUTPUT A: %s

            OUTPUT B: %s

            RUBRIC: %s
            %s

            Which output is better? Consider accuracy, completeness, clarity, and adherence to the rubric.
            Provide your confidence in the decision from 0.0 (uncertain) to 1.0 (certain).
            Output format: {"winner": "A" or "B", "confidence": <number>, "reasoning": "<string>"}
            """.formatted(
            sanitize(a.prompt()),
            sanitize(a.actualOutput() != null ? a.actualOutput() : "N/A"),
            sanitize(b.actualOutput() != null ? b.actualOutput() : "N/A"),
            sanitize(a.rubric() != null ? a.rubric() : "General quality and correctness"),
            criteriaText.toString()
        );
    }

    private String sanitize(String input) {
        if (input == null) return "N/A";
        return input.replace("\n", " ").replace("\r", " ").replace("\"", "'").trim();
    }

    private JudgeResult parseAndValidate(String content, String schema, boolean isPairwise) {
        try {
            String jsonContent = extractJson(content);
            JsonNode node = objectMapper.readTree(jsonContent);

            if (isPairwise) {
                String winner = node.get("winner").asText();
                if (!"A".equals(winner) && !"B".equals(winner)) return null;
                double confidence = node.get("confidence").asDouble();
                String reasoning = node.get("reasoning").asText();
                if (confidence < 0.0 || confidence > 1.0) return null;
                if (reasoning == null || reasoning.isBlank()) return null;
                return new JudgeResult(0, reasoning, confidence, Map.of("winner", winner));
            } else {
                double score = node.get("score").asDouble();
                double confidence = node.get("confidence").asDouble();
                String reasoning = node.get("reasoning").asText();
                if (score < 0.0 || score > 1.0) return null;
                if (confidence < 0.0 || confidence > 1.0) return null;
                if (reasoning == null || reasoning.isBlank()) return null;
                return new JudgeResult(score, reasoning, confidence, Map.of());
            }
        } catch (Exception e) {
            return null;
        }
    }

    private String extractJson(String content) {
        var matcher = JSON_BLOCK_PATTERN.matcher(content);
        if (matcher.find()) {
            return matcher.group(0);
        }
        return content;
    }

    public static class JudgeException extends RuntimeException {
        public JudgeException(String message) { super(message); }
        public JudgeException(String message, Throwable cause) { super(message, cause); }
    }
}
