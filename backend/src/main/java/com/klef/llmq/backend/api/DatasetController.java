package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.DatasetService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/datasets")
public class DatasetController {
    private final DatasetRepository datasets;
    private final DatasetService datasetService;
    private final ProjectMemberRepository members;

    public DatasetController(DatasetRepository datasets, DatasetService datasetService, ProjectMemberRepository members) {
        this.datasets = datasets;
        this.datasetService = datasetService;
        this.members = members;
    }

    public record CreateDatasetRequest(@NotBlank @Size(max = 200) String name, @Size(max = 2000) String description) {}
    public record DatasetResponse(String id, String name, String description, Instant createdAt) {}
    public record DatasetVersionRequest(@NotBlank @Size(max = 2000) String description,
                                        @Size(min = 1, max = 5000) List<@Valid DatasetItemRequest> items) {}
    public record DatasetItemRequest(@NotBlank @Size(max = 20000) String input,
                                     @Size(max = 20000) String expectedOutput,
                                     @Size(max = 10000) String rubric,
                                     @Size(max = 32) List<@Size(max = 64) String> tags) {}
    public record DatasetVersionResponse(String id, int version, String description, int itemCount, Instant createdAt) {}
    public record DatasetItemResponse(String id, String input, String expectedOutput, String rubric, List<String> tags, Instant createdAt) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DatasetResponse create(@PathVariable String projectId, @Valid @RequestBody CreateDatasetRequest req,
                                  HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        Dataset dataset = datasetService.create(projectId, req.name(), req.description());
        return new DatasetResponse(dataset.getId(), dataset.getName(), dataset.getDescription(), dataset.getCreatedAt());
    }

    @GetMapping
    public Page<DatasetResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                      HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return datasetService.findByProjectId(projectId, pageable)
                .map(d -> new DatasetResponse(d.getId(), d.getName(), d.getDescription(), d.getCreatedAt()));
    }

    @GetMapping("/{datasetId}")
    public DatasetResponse get(@PathVariable String projectId, @PathVariable String datasetId, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        Dataset dataset = datasetService.getByIdAndProjectId(datasetId, projectId);
        return new DatasetResponse(dataset.getId(), dataset.getName(), dataset.getDescription(), dataset.getCreatedAt());
    }

    @PostMapping("/{datasetId}/versions")
    @ResponseStatus(HttpStatus.CREATED)
    public DatasetVersionResponse createVersion(@PathVariable String projectId, @PathVariable String datasetId,
                                                @Valid @RequestBody DatasetVersionRequest req, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        String userId = AuthPrincipal.userId();
        List<DatasetItem> items = req.items().stream()
                .map(i -> new DatasetItem(null, null, i.input(), i.expectedOutput(), i.rubric(), i.tags(), Instant.now()))
                .toList();
        DatasetVersion version = datasetService.createVersion(userId, projectId, datasetId, req.description(), items);
        return new DatasetVersionResponse(version.getId(), version.getVersion(), version.getDescription(),
                version.getItemCount(), version.getCreatedAt());
    }

    @GetMapping("/{datasetId}/versions")
    public Page<DatasetVersionResponse> listVersions(@PathVariable String projectId, @PathVariable String datasetId,
                                                     @PageableDefault(size = 20) Pageable pageable, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return datasetService.findVersions(projectId, datasetId, pageable)
                .map(v -> new DatasetVersionResponse(v.getId(), v.getVersion(), v.getDescription(),
                        v.getItemCount(), v.getCreatedAt()));
    }

    @GetMapping("/{datasetId}/versions/{version}")
    public DatasetVersionResponse getVersion(@PathVariable String projectId, @PathVariable String datasetId,
                                             @PathVariable int version, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        DatasetVersion v = datasetService.getVersion(projectId, datasetId, version);
        return new DatasetVersionResponse(v.getId(), v.getVersion(), v.getDescription(),
                v.getItemCount(), v.getCreatedAt());
    }

    @GetMapping("/{datasetId}/versions/{version}/items")
    public Page<DatasetItemResponse> listItems(@PathVariable String projectId, @PathVariable String datasetId,
                                               @PathVariable int version, @PageableDefault(size = 50) Pageable pageable,
                                               HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return datasetService.findItems(projectId, datasetId, version, pageable)
                .map(i -> new DatasetItemResponse(i.getId(), i.getInput(), i.getExpectedOutput(),
                        i.getRubric(), i.getTags(), i.getCreatedAt()));
    }

    @PostMapping("/{datasetId}/versions/{version}/lock")
    public void lockVersion(@PathVariable String projectId, @PathVariable String datasetId,
                            @PathVariable int version, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        datasetService.lockVersion(projectId, datasetId, version);
    }

    @DeleteMapping("/{datasetId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String projectId, @PathVariable String datasetId, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        datasetService.deleteDataset(projectId, datasetId);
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
