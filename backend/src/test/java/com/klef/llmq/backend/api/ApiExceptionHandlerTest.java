package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.HttpRequestMethodNotSupportedException;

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

    @Test
    void invalidTypedParametersAndMethodsUseClientErrorStatuses() {
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/projects/p1/datasets/invalid/versions/not-a-number");
        var mismatch = new MethodArgumentTypeMismatchException("not-a-number", Integer.class, "version", null, null);
        var badParameter = handler.typeMismatch(mismatch, request);
        assertThat(badParameter.getStatusCode().value()).isEqualTo(400);
        assertThat(badParameter.getBody().detail()).isEqualTo("A request parameter has an invalid value");

        var method = handler.methodNotAllowed(new HttpRequestMethodNotSupportedException("PATCH"), request);
        assertThat(method.getStatusCode().value()).isEqualTo(405);
        assertThat(method.getBody().detail()).isEqualTo("This request method is not supported");
    }
}
