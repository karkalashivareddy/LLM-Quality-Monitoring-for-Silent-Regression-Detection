package com.klef.llmq.backend.api;

import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import com.klef.llmq.backend.observability.CorrelationIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import java.util.stream.Collectors;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ProblemResponse> validation(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, Object> errors = ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(FieldError::getField, FieldError::getDefaultMessage, (a, b) -> a));
        return problem(HttpStatus.BAD_REQUEST, "Validation failed", "Request validation failed", request, errors);
    }

    @ExceptionHandler(BadCredentialsException.class)
    ResponseEntity<ProblemResponse> badCredentials(BadCredentialsException ex, HttpServletRequest request) {
        return problem(HttpStatus.UNAUTHORIZED, "Unauthorized", "Invalid credentials", request, Map.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ProblemResponse> denied(AccessDeniedException ex, HttpServletRequest request) {
        return problem(HttpStatus.FORBIDDEN, "Forbidden", "Access denied", request, Map.of());
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemResponse> status(ResponseStatusException ex, HttpServletRequest request) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        String detail = ex.getReason() == null ? status.getReasonPhrase() : ex.getReason();
        return problem(status, status.getReasonPhrase(), detail, request, Map.of());
    }

    @ExceptionHandler({org.springframework.web.servlet.resource.NoResourceFoundException.class, org.springframework.web.servlet.NoHandlerFoundException.class})
    ResponseEntity<ProblemResponse> notFound(Exception ex, HttpServletRequest request) {
        return problem(HttpStatus.NOT_FOUND, "Not Found", "Resource not found", request, Map.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ProblemResponse> typeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
        return problem(HttpStatus.BAD_REQUEST, "Invalid parameter", "A request parameter has an invalid value", request, Map.of());
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<ProblemResponse> methodNotAllowed(HttpRequestMethodNotSupportedException ex, HttpServletRequest request) {
        return problem(HttpStatus.METHOD_NOT_ALLOWED, "Method not allowed", "This request method is not supported", request, Map.of());
    }

    @ExceptionHandler({IllegalArgumentException.class, org.springframework.http.converter.HttpMessageNotReadableException.class})
    ResponseEntity<ProblemResponse> badRequest(Exception ex, HttpServletRequest request) {
        String detail = ex instanceof IllegalArgumentException ? ex.getMessage() : "Malformed request";
        return problem(HttpStatus.BAD_REQUEST, "Bad request", detail, request, Map.of());
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemResponse> generic(Exception ex, HttpServletRequest request) {
        org.slf4j.LoggerFactory.getLogger(ApiExceptionHandler.class)
            .error("Unhandled request failure correlationId={} exceptionType={}",
                MDC.get(CorrelationIdFilter.MDC_KEY), ex.getClass().getName());
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error", "Unexpected error", request, Map.of());
    }

    private ResponseEntity<ProblemResponse> problem(HttpStatus status, String title, String detail, HttpServletRequest request,
                                                     Map<String, Object> errors) {
        ProblemResponse body = new ProblemResponse("about:blank", title, status.value(), detail, request.getRequestURI(),
            Instant.now(), MDC.get(CorrelationIdFilter.MDC_KEY), errors);
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON).body(body);
    }
}
