// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FileUpload } from "./file-upload";

afterEach(cleanup);

describe("FileUpload", () => {
  it("passes an accepted file to the parent", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload accept=".json" onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();

    await user.upload(input!, new File(["{}"], "data.json", { type: "application/json" }));

    expect(onFilesChange).toHaveBeenCalledWith([
      expect.objectContaining({ name: "data.json" }),
    ]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows an accessible error for a rejected file", async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload accept=".json" onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    fireEvent.change(input, {
      target: { files: [new File(["text"], "notes.txt", { type: "text/plain" })] },
    });

    expect((await screen.findByRole("alert")).textContent).toContain(
      "notes.txt is not an accepted file type",
    );
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it("announces a size error and does not pass the oversized file", async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileUpload maxSize={2} onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    fireEvent.change(input, {
      target: { files: [new File(["large"], "large.json", { type: "application/json" })] },
    });

    expect((await screen.findByRole("alert")).textContent).toContain(
      "large.json exceeds maximum size of 2 B",
    );
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it("appends in multiple mode and exposes remove actions", async () => {
    const user = userEvent.setup();
    const first = new File(["1"], "one.txt", { type: "text/plain" });
    const onFilesChange = vi.fn();
    const { container, rerender } = render(
      <FileUpload multiple value={[first]} onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    await user.upload(input, new File(["2"], "two.txt", { type: "text/plain" }));
    expect(onFilesChange).toHaveBeenCalledWith([
      first,
      expect.objectContaining({ name: "two.txt" }),
    ]);

    rerender(
      <FileUpload multiple value={[first]} onFilesChange={onFilesChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Remove one.txt" }));
    await waitFor(() => expect(onFilesChange).toHaveBeenLastCalledWith([]));
  });
});
