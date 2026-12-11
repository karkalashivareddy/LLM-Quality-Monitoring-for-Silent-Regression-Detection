package com.klef.llmq.backend.judge;

import java.util.List;
import java.util.Map;
import java.util.ArrayList;

public final class CalibrationFixture {

    public record Fixture(
        String id,
        String prompt,
        String actualOutput,
        String expectedOutput,
        String rubric,
        List<String> criteria,
        double humanScore,
        Map<String, Object> metadata
    ) {}

    public record CalibrationReport(
        double pearsonCorrelation,
        double spearmanCorrelation,
        double accuracy,
        double cohensKappa,
        int sampleSize,
        double meanAbsoluteError,
        double rootMeanSquaredError,
        List<Point> points,
        String judgeName
    ) {}

    public record Point(
        String fixtureId,
        double humanScore,
        double judgeScore,
        double confidence
    ) {}

    private static final List<Fixture> DEFAULT_FIXTURES = List.of(
        new Fixture(
            "fixture-1",
            "What is the capital of France?",
            "The capital of France is Paris.",
            "The capital of France is Paris.",
            "Factual correctness",
            List.of("Factual accuracy", "Completeness"),
            1.0,
            Map.of("category", "factual", "difficulty", "easy")
        ),
        new Fixture(
            "fixture-2",
            "What is the capital of France?",
            "The capital of France is London.",
            "The capital of France is Paris.",
            "Factual correctness",
            List.of("Factual accuracy", "Completeness"),
            0.0,
            Map.of("category", "factual", "difficulty", "easy")
        ),
        new Fixture(
            "fixture-3",
            "Explain photosynthesis in simple terms.",
            "Photosynthesis is how plants make food using sunlight, water, and carbon dioxide.",
            "Photosynthesis is the process by which plants convert sunlight, water, and CO2 into glucose and oxygen.",
            "Scientific accuracy and clarity",
            List.of("Accuracy", "Clarity", "Completeness"),
            0.9,
            Map.of("category", "explanation", "difficulty", "medium")
        ),
        new Fixture(
            "fixture-4",
            "Explain photosynthesis in simple terms.",
            "Plants eat sunlight to grow.",
            "Photosynthesis is the process by which plants convert sunlight, water, and CO2 into glucose and oxygen.",
            "Scientific accuracy and clarity",
            List.of("Accuracy", "Clarity", "Completeness"),
            0.3,
            Map.of("category", "explanation", "difficulty", "medium")
        ),
        new Fixture(
            "fixture-5",
            "Write a Python function to calculate factorial.",
            "def factorial(n):\n    if n == 0:\n        return 1\n    return n * factorial(n-1)",
            "def factorial(n):\n    if n < 0:\n        raise ValueError\n    result = 1\n    for i in range(1, n+1):\n        result *= i\n    return result",
            "Code correctness and style",
            List.of("Correctness", "Edge case handling", "Style"),
            0.8,
            Map.of("category", "code", "difficulty", "medium")
        ),
        new Fixture(
            "fixture-6",
            "Write a Python function to calculate factorial.",
            "def factorial(n):\n    return n * factorial(n-1)",
            "def factorial(n):\n    if n < 0:\n        raise ValueError\n    result = 1\n    for i in range(1, n+1):\n        result *= i\n    return result",
            "Code correctness and style",
            List.of("Correctness", "Edge case handling", "Style"),
            0.2,
            Map.of("category", "code", "difficulty", "medium")
        ),
        new Fixture(
            "fixture-7",
            "Summarize the causes of World War I.",
            "World War I was caused by militarism, alliances, imperialism, and nationalism, triggered by the assassination of Archduke Franz Ferdinand.",
            "The main causes of WWI were militarism, alliance systems, imperialism, and nationalism (MAIN), with the assassination of Archduke Franz Ferdinand as the immediate trigger.",
            "Historical accuracy and completeness",
            List.of("Accuracy", "Completeness", "Structure"),
            0.95,
            Map.of("category", "history", "difficulty", "hard")
        ),
        new Fixture(
            "fixture-8",
            "Summarize the causes of World War I.",
            "World War I started because Germany invaded Poland.",
            "The main causes of WWI were militarism, alliance systems, imperialism, and nationalism (MAIN), with the assassination of Archduke Franz Ferdinand as the immediate trigger.",
            "Historical accuracy and completeness",
            List.of("Accuracy", "Completeness", "Structure"),
            0.0,
            Map.of("category", "history", "difficulty", "hard")
        ),
        new Fixture(
            "fixture-9",
            "What is 2+2?",
            "2+2=4",
            "2+2=4",
            "Mathematical correctness",
            List.of("Accuracy"),
            1.0,
            Map.of("category", "math", "difficulty", "trivial")
        ),
        new Fixture(
            "fixture-10",
            "What is 2+2?",
            "2+2=5",
            "2+2=4",
            "Mathematical correctness",
            List.of("Accuracy"),
            0.0,
            Map.of("category", "math", "difficulty", "trivial")
        )
    );

    public static List<Fixture> getDefaultFixtures() {
        return new ArrayList<>(DEFAULT_FIXTURES);
    }

    public static List<Fixture> getFixturesByCategory(String category) {
        return DEFAULT_FIXTURES.stream()
            .filter(f -> category.equals(f.metadata().get("category")))
            .toList();
    }

    public static List<Fixture> getFixturesByDifficulty(String difficulty) {
        return DEFAULT_FIXTURES.stream()
            .filter(f -> difficulty.equals(f.metadata().get("difficulty")))
            .toList();
    }

    private CalibrationFixture() {}
}
