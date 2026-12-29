// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RegressionObservatory } from "@/components/regression-observatory";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

describe("RegressionObservatory", () => {
  it("exposes an accessible SVG description and clearly labels illustrative data", () => {
    const { container } = render(<RegressionObservatory analysis={calculateObservatoryDemo()} revision={0} />);

    const image = screen.getByRole("group", { name: "Paired baseline and candidate quality observations" });
    const mobileImage = screen.getByRole("group", { name: "Scatter plot of 24 baseline and candidate paired quality scores" });
    expect(image.getAttribute("aria-labelledby")).toBe("observatory-title");
    expect(image.getAttribute("aria-describedby")).toBe("observatory-description");
    expect(mobileImage.getAttribute("aria-label")).toContain("24 baseline and candidate paired quality scores");
    expect(screen.getByText("Illustrative sample data")).toBeTruthy();
    expect(screen.getAllByText("Paired observations")).toHaveLength(2);
    expect(screen.getByText(/95% bootstrap interval/)).toBeTruthy();
    expect(image.querySelectorAll("circle")).toHaveLength(25);
    expect(mobileImage.querySelectorAll("circle")).toHaveLength(24);
    expect(mobileImage.querySelectorAll('[role="button"][tabindex="0"]')).toHaveLength(24);
    expect(container.querySelectorAll("svg title")).toHaveLength(49);
  });
});
