package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;

class ApiExceptionHandlerTest {
    private final ApiExceptionHandler handler = new ApiExceptionHandler();

    @Test
    void internalErrorsUseProblemJsonWithoutExposingExceptionDetails() {
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/test");
        var response = handler.generic(new IllegalStateException("private implementation detail"), request);
        assertThat(response.getStatusCode().value()).isEqualTo(500);
        assertThat(response.getHeaders().getContentType()).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(response.getBody().detail()).isEqualTo("Unexpected error");
    }
}
