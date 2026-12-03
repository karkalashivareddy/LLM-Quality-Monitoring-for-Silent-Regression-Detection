package com.klef.llmq.backend.judge;

import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Random;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class PairwiseJudge implements Judge {
    private final LLMProvider provider;
    private final Random rng = new Random();
    private static final Pattern WINNER_PATTERN = Pattern.compile("WINNER:\\s*(A|B)");
    private static final Pattern RATIONALE_PATTERN = Pattern.compile("RATIONALE:\\s*(.+)");

    public PairwiseJudge(LLMProvider provider) {
        this.provider = provider;
    }

    @Override
    public String getName() { return "pairwise-judge:" + provider.getName(); }

    @Override
    public JudgeResult judge(JudgeInput input) {
        // For pairwise, we need two outputs to compare
        // This is a simplified version - in practice you'd have baseline vs candidate
        String prompt = buildPairwisePrompt(input);
        LLMRequest request = new LLMRequest(prompt, Map.of("temperature", 0.1, "max_tokens", 500), 500, 0.1);
        LLMResponse response = provider.complete(request);
        
        String winner = extractWinner(response.getContent());
        String rationale = extractRationale(response.getContent());
        
        // Convert winner to score: A=1.0, B=0.0 (or vice versa based on randomization)
        double score = "A".equals(winner) ? 1.0 : 0.0;
        
        return new JudgeResult(score, rationale, Map.of("winner", winner, "raw_response", response.getContent()));
    }

    public JudgeResult judgePair(JudgeInput inputA, JudgeInput inputB) {
        // Randomize position to reduce position bias
        boolean swap = rng.nextBoolean();
        
        JudgeInput first = swap ? inputB : inputA;
        JudgeInput second = swap ? inputA : inputB;
        
        String prompt = buildPairwisePrompt(first, second);
        LLMRequest request = new LLMRequest(prompt, Map.of("temperature", 0.1, "max_tokens", 500), 500, 0.1);
        LLMResponse response = provider.complete(request);
        
        String winner = extractWinner(response.getContent());
        String rationale = extractRationale(response.getContent());
        
        // Map winner back to original positions
        boolean firstWins = "A".equals(winner);
        double score = (swap ? !firstWins : firstWins) ? 1.0 : 0.0;
        
        return new JudgeResult(score, rationale, Map.of(
            "winner", winner,
            "swapped", swap,
            "raw_response", response.getContent()
        ));
    }

    private String buildPairwisePrompt(JudgeInput a, JudgeInput b) {
        return """
            You are an impartial judge comparing two LLM outputs for the same prompt.
            
            PROMPT: %s
            
            OUTPUT A: %s
            
            OUTPUT B: %s
            
            RUBRIC: %s
            
            Which output is better? Consider accuracy, completeness, clarity, and adherence to the rubric.
            Respond ONLY in this format:
            WINNER: A or B
            RATIONALE: <brief explanation>
            """.formatted(
            a.prompt(),
            a.actualOutput() != null ? a.actualOutput() : "N/A",
            b.actualOutput() != null ? b.actualOutput() : "N/A",
            a.rubric() != null ? a.rubric() : "General quality and correctness"
        );
    }

    private String buildPairwisePrompt(JudgeInput input) {
        // Single input version - compare against expected
        return buildPairwisePrompt(
            new JudgeInput(input.prompt(), input.expectedOutput(), input.expectedOutput(), input.rubric(), Map.of()),
            input
        );
    }

    private String extractWinner(String content) {
        Matcher m = WINNER_PATTERN.matcher(content);
        if (m.find()) {
            return m.group(1);
        }
        return "A";
    }

    private String extractRationale(String content) {
        Matcher m = RATIONALE_PATTERN.matcher(content);
        if (m.find()) {
            return m.group(1).trim();
        }
        return content;
    }
}