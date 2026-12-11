package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.TrendPoint;
import com.klef.llmq.backend.repository.TrendPointRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/trends")
public class TrendController {
    private final TrendPointRepository trends;
    private final ProjectMemberRepository members;

    public TrendController(TrendPointRepository trends, ProjectMemberRepository members) {
        this.trends = trends;
        this.members = members;
    }

    public record TrendResponse(String id, String metricName, double value,
                                String runId, Instant recordedAt) {}

    @GetMapping
    public Page<TrendResponse> list(@PathVariable String projectId,
                                    @RequestParam(required = false) String metricName,
                                    @PageableDefault(size = 50) Pageable pageable,
                                    HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        if (metricName != null) {
            return trends.findByProjectIdAndMetricName(projectId, metricName, pageable).map(this::toResponse);
        }
        return trends.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    private TrendResponse toResponse(TrendPoint t) {
        return new TrendResponse(t.getId(), t.getMetricName(), t.getValue(), t.getRunId(), t.getRecordedAt());
    }

    private void requireRole(String projectId, HttpServletRequest http, java.util.Set<Role> allowed) {
        String userId = AuthPrincipal.userId();
        var member = members.findByProjectIdAndUserId(projectId, userId).orElse(null);
        if (member == null) {
            throw new AccessDeniedException("No project access");
        }
        if (!allowed.contains(member.getRole())) {
            throw new AccessDeniedException("Insufficient project role");
        }
    }
}