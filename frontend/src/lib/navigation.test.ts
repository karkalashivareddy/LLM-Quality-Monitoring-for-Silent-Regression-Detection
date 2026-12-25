import { describe, expect, it } from "vitest";
import { getPageTitle, getWorkspaceHref, isWorkspaceRouteSegment } from "./navigation";

describe("workspace navigation", () => {
  it("distinguishes the project list from a project overview", () => {
    expect(getPageTitle("/projects")).toBe("Projects");
    expect(getPageTitle("/projects/p-123")).toBe("Overview");
  });

  it("uses the same title for resource lists and detail routes", () => {
    expect(getPageTitle("/projects/p-123/gates")).toBe("Quality Gates");
    expect(getPageTitle("/projects/p-123/gates/g-456")).toBe("Quality Gates");
  });

  it("handles application routes outside a project workspace", () => {
    expect(getPageTitle("/login")).toBe("Overview");
    expect(getPageTitle("/projects/p-123/unknown")).toBe("Overview");
  });

  it("builds safe workspace links and routes missing projects to the project list", () => {
    expect(getWorkspaceHref("p/123", "gates")).toBe("/projects/p%2F123/gates");
    expect(getWorkspaceHref(undefined, "gates")).toBe("/projects");
    expect(getWorkspaceHref(undefined, "projects")).toBe("/projects");
  });

  it("recognizes workspace section names that must never be interpreted as project IDs", () => {
    expect(isWorkspaceRouteSegment("alerts")).toBe(true);
    expect(isWorkspaceRouteSegment("prompts")).toBe(true);
    expect(isWorkspaceRouteSegment("overview")).toBe(true);
    expect(isWorkspaceRouteSegment("not-a-project")).toBe(false);
    expect(isWorkspaceRouteSegment(undefined)).toBe(false);
  });
});
