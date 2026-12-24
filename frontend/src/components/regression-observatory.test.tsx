// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RegressionObservatory } from "@/components/regression-observatory";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

describe("RegressionObservatory", () => {
  it("exposes an accessible SVG description and clearly labels illustrative data", () => {
    const { container } = render(<RegressionObservatory analysis={calculateObservatoryDemo()} revision={0} />);

    const image = screen.getByRole("img", { name: "Paired baseline and candidate quality observations" });
    expect(image.getAttribute("aria-labelledby")).toBe("observatory-title");
    expect(image.getAttribute("aria-describedby")).toBe("observatory-description");
    expect(screen.getByText("Illustrative sample data")).toBeTruthy();
    expect(screen.getByText("Paired observations")).toBeTruthy();
    expect(screen.getByText(/95% bootstrap interval/)).toBeTruthy();
    expect(container.querySelectorAll("svg circle")).toHaveLength(25);
  });
});
