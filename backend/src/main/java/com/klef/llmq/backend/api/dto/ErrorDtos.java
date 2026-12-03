package com.klef.llmq.backend.api.dto;

import java.time.Instant;
import java.util.Map;

public final class ErrorDtos {
    private ErrorDtos() {}

    public record ProblemResponse(String type, String title, int status, String detail, String instance, Instant timestamp,
                                  String correlationId, Map<String, Object> errors) {}
}
