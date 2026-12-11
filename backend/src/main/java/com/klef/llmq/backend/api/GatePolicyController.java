package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.GatePolicyService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/gates")
public class GatePolicyController {
    private final GatePolicyService gateService;
    private final GatePolicyRepository gatePolicies;
    private final ProjectMemberRepository members;

    public GatePolicyController(GatePolicyService gateService, GatePolicyRepository gatePolicies,
                                ProjectMemberRepository members) {
        this.gateService = gateService;
        this.gatePolicies = gatePolicies;
        this.members = members;
    }

    public record CreateGateRequest(@NotBlank @Size(max = 200) String name,
                                    @Size(max = 2000) String description,
                                    double alpha, double targetPower,
                                    @Valid List<MetricConfigRequest> metrics) {}
    public record MetricConfigRequest(@NotBlank String name, boolean binary,
                                      double tolerance, boolean higherIsBetter) {}
    public record GateResponse(String id, String name, String description,
                               double alpha, double targetPower,
                               List<MetricConfigResponse> metrics,
                               boolean enabled, Instant createdAt) {}
    public record MetricConfigResponse(String name, boolean binary, double tolerance, boolean higherIsBetter) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GateResponse create(@PathVariable String projectId, @Valid @RequestBody CreateGateRequest req,
                               HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        GatePolicy policy = gateService.create(projectId, req.name(), req.description(),
                req.alpha(), req.targetPower(), req.metrics());
        return toResponse(policy);
    }

    @GetMapping
    public Page<GateResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                   HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return gatePolicies.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    @GetMapping("/{gateId}")
    public GateResponse get(@PathVariable String projectId, @PathVariable String gateId,
                            HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        GatePolicy policy = gatePolicies.findById(gateId)
                .orElseThrow(() -> new IllegalArgumentException("Gate policy not found"));
        if (!policy.getProjectId().equals(projectId)) {
            throw new AccessDeniedException("Access denied");
        }
        return toResponse(policy);
    }

    @PatchMapping("/{gateId}")
    public GateResponse update(@PathVariable String projectId, @PathVariable String gateId,
                               @Valid @RequestBody CreateGateRequest req, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        GatePolicy policy = gateService.update(gateId, projectId, req.name(), req.description(),
                req.alpha(), req.targetPower(), req.metrics());
        return toResponse(policy);
    }

    @PostMapping("/{gateId}/disable")
    public void disable(@PathVariable String projectId, @PathVariable String gateId,
                        HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        gateService.setEnabled(gateId, projectId, false);
    }

    @PostMapping("/{gateId}/enable")
    public void enable(@PathVariable String projectId, @PathVariable String gateId,
                       HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        gateService.setEnabled(gateId, projectId, true);
    }

    private GateResponse toResponse(GatePolicy p) {
        return new GateResponse(p.getId(), p.getName(), p.getDescription(),
                p.getAlpha(), p.getTargetPower(),
                p.getMetrics().stream().map(m -> new MetricConfigResponse(m.getName(), m.isBinary(),
                        m.getTolerance(), m.isHigherIsBetter())).toList(),
                p.isEnabled(), p.getCreatedAt());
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
