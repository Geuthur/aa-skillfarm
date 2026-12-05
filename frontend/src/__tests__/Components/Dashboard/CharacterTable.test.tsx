// React
import { MemoryRouter } from "react-router-dom";

// Third Party
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// AA Skillfarm
import type { CharacterSummarySchema } from "@/Api/schema";
import { CharacterTable } from "@/Components/Dashboard/CharacterTable";

const buildCharacter = (overrides: Partial<CharacterSummarySchema> = {}): CharacterSummarySchema => ({
  character_id: 1001,
  character_name: "Test Pilot",
  corporation_id: 2001,
  corporation_name: "Test Corp",
  corporation_ticker: "TC",
  portrait_url: "https://images.evetech.net/characters/1001/portrait",
  total_sp: 5500000,
  is_training: true,
  current_training_skill: "Biology V",
  training_start_date: "2026-10-01T10:00:00Z",
  training_finish_date: "2026-10-10T10:00:00Z",
  queue_finish_date: "2026-10-15T10:00:00Z",
  queue_paused_acknowledged: false,
  progress_percent: 45,
  extractions_ready_count: 1,
  extraction_acknowledged: false,
  extraction_acknowledged_at: null,
  notification_enabled: true,
  last_update: "2026-10-05 12:00:00",
  update_status: "ok",
  ...overrides,
});

describe("CharacterTable", () => {
  it("should render characters table with headers and data", () => {
    // Test Data
    const characters = [buildCharacter()];

    // Test Action
    render(
      <MemoryRouter>
        <CharacterTable
          characters={characters}
          onViewQueue={vi.fn()}
          onOpenSetup={vi.fn()}
          onAcknowledgeExtractions={vi.fn()}
          onAcknowledgePaused={vi.fn()}
        />
      </MemoryRouter>,
    );

    // Expected Result
    expect(screen.getByText("Test Pilot")).toBeInTheDocument();
    expect(screen.getByText("Test Corp [TC]")).toBeInTheDocument();
    expect(screen.getByText("5.50M")).toBeInTheDocument();
    expect(screen.getByText("10-05 12:00:00")).toBeInTheDocument();
  });

  it("should render empty state when characters list is empty", () => {
    // Test Data
    const characters: CharacterSummarySchema[] = [];

    // Test Action
    render(
      <MemoryRouter>
        <CharacterTable
          characters={characters}
          onViewQueue={vi.fn()}
          onOpenSetup={vi.fn()}
          onAcknowledgeExtractions={vi.fn()}
          onAcknowledgePaused={vi.fn()}
        />
      </MemoryRouter>,
    );

    // Expected Result
    expect(screen.getByText("No characters found")).toBeInTheDocument();
  });

  it("should call callbacks on action button clicks", async () => {
    // Test Data
    const user = userEvent.setup();
    const onViewQueue = vi.fn();
    const onOpenSetup = vi.fn();
    const onAcknowledgeExtractions = vi.fn();
    const onAcknowledgePaused = vi.fn();

    const char = buildCharacter({
      is_training: false,
      queue_paused_acknowledged: false,
      extractions_ready_count: 2,
      extraction_acknowledged: false,
    });

    // Test Action
    render(
      <MemoryRouter>
        <CharacterTable
          characters={[char]}
          onViewQueue={onViewQueue}
          onOpenSetup={onOpenSetup}
          onAcknowledgeExtractions={onAcknowledgeExtractions}
          onAcknowledgePaused={onAcknowledgePaused}
        />
      </MemoryRouter>,
    );

    const ackBtn = screen.getByRole("button", { name: /^Acknowledge$/i });
    await user.click(ackBtn);

    const idleBtn = screen.getByRole("button", { name: /Acknowledge Idle/i });
    await user.click(idleBtn);

    const pilotName = screen.getByText("Test Pilot");
    await user.click(pilotName);

    // Expected Result
    expect(onAcknowledgeExtractions).toHaveBeenCalledWith(1001);
    expect(onAcknowledgePaused).toHaveBeenCalledWith(1001);
    expect(onViewQueue).toHaveBeenCalledWith(1001);
  });

  it("should render status badges correctly for ok, error, and token_error", () => {
    // Test Data
    const okChar = buildCharacter({ character_id: 1, update_status: "ok" });
    const errChar = buildCharacter({
      character_id: 2,
      character_name: "Error Pilot",
      update_status: "error",
    });
    const tokenErrChar = buildCharacter({
      character_id: 3,
      character_name: "Token Error Pilot",
      update_status: "token_error",
    });

    // Test Action
    render(
      <MemoryRouter>
        <CharacterTable
          characters={[okChar, errChar, tokenErrChar]}
          onViewQueue={vi.fn()}
          onOpenSetup={vi.fn()}
          onAcknowledgeExtractions={vi.fn()}
          onAcknowledgePaused={vi.fn()}
        />
      </MemoryRouter>,
    );

    // Expected Result
    expect(screen.getByText("OK")).toBeInTheDocument();
    expect(screen.getByText("Sync Error")).toBeInTheDocument();
    expect(screen.getByText("Token Error")).toBeInTheDocument();
  });

  it("should hide the write actions when the user may only see the characters", () => {
    // Test Data
    const char = buildCharacter({
      is_training: false,
      queue_paused_acknowledged: false,
      extractions_ready_count: 2,
      extraction_acknowledged: false,
    });

    // Test Action
    render(
      <MemoryRouter>
        <CharacterTable
          characters={[char]}
          onViewQueue={vi.fn()}
          onOpenSetup={vi.fn()}
          onAcknowledgeExtractions={vi.fn()}
          onAcknowledgePaused={vi.fn()}
          canManage={false}
        />
      </MemoryRouter>,
    );

    // Expected Result
    expect(screen.getByText("Test Pilot")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Acknowledge$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Acknowledge Idle/i })).not.toBeInTheDocument();
    // Only the skill queue button is left in the actions cell
    const cells = screen.getByText("Test Pilot").closest("tr")?.querySelectorAll("td");
    expect(cells?.[cells.length - 1].querySelectorAll("button")).toHaveLength(1);
    // The pilot name keeps its copy button for the in-game search
    expect(screen.getByRole("button", { name: "Copy name" })).toBeInTheDocument();
  });
});
