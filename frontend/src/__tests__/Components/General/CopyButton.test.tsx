// Third Party
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// AA Skillfarm
import { CopyButton } from "@/Components/General";

describe("CopyButton", () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
  });

  it("should copy the text to the clipboard", async () => {
    // Test Data
    writeText.mockResolvedValueOnce(undefined);
    const onRowClick = vi.fn();
    render(
      <div onClick={onRowClick}>
        <CopyButton text="Alice Pilot" />
      </div>,
    );

    // Test Action
    fireEvent.click(screen.getByRole("button", { name: "Copy name" }));

    // Expected Result
    expect(writeText).toHaveBeenCalledWith("Alice Pilot");
    expect(onRowClick).not.toHaveBeenCalled();
    await waitFor(() => expect(document.querySelector(".text-success")).not.toBeNull());
  });

  it("should not show the check mark when the clipboard refuses", async () => {
    // Test Data
    writeText.mockRejectedValueOnce(new Error("denied"));
    render(<CopyButton text="Alice Pilot" />);

    // Test Action
    fireEvent.click(screen.getByRole("button", { name: "Copy name" }));

    // Expected Result
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(document.querySelector(".text-success")).toBeNull();
  });
});
