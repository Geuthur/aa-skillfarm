// React
import { MemoryRouter } from "react-router-dom";

// Third Party
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

// AA Skillfarm
import * as skillsCalls from "@/Api/calls/skills";
import type { SkillCharactersResponse } from "@/Api/schema";
import { SkillSearchPage } from "@/Pages/SkillSearchPage";

vi.mock("@/Api/calls/skills", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/Api/calls/skills")>();
  return { ...actual, fetchSkills: vi.fn(), fetchSkillCharacters: vi.fn() };
});

const skills = [
  { skill_id: 3411, skill_name: "Cybernetics" },
  { skill_id: 3300, skill_name: "Gunnery" },
];

const result: SkillCharactersResponse = {
  skill: skills[0],
  characters: [
    {
      character_id: 90000001,
      character_name: "Alice Pilot",
      corporation_name: "Test Corp",
      corporation_ticker: "TEST",
      portrait_url: "https://images.evetech.net/characters/90000001/portrait",
      owner_name: "Alice Main",
      active_level: 4,
      trained_level: 5,
      skillpoints: 256000,
    },
  ],
};

const renderPage = (searchParams = "") => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter searchParams={searchParams} hasMemory>
        <MemoryRouter initialEntries={["/skillfarm/skills/"]}>
          <SkillSearchPage />
        </MemoryRouter>
      </NuqsTestingAdapter>
    </QueryClientProvider>,
  );
};

describe("SkillSearchPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(skillsCalls.fetchSkills).mockResolvedValue(skills);
    vi.mocked(skillsCalls.fetchSkillCharacters).mockResolvedValue(result);
  });

  it("should show a hint before a skill is chosen", async () => {
    // Test Action
    renderPage();

    // Expected Result
    expect(await screen.findByText(/Enter a skill/)).toBeInTheDocument();
    expect(skillsCalls.fetchSkillCharacters).not.toHaveBeenCalled();
  });

  it("should suggest matching skills and load the characters of the chosen one", async () => {
    // Test Data
    renderPage();
    await vi.waitFor(() => expect(skillsCalls.fetchSkills).toHaveBeenCalled());

    // Test Action
    fireEvent.change(screen.getByLabelText("Skill name"), { target: { value: "cyber" } });
    fireEvent.click(await screen.findByText("Cybernetics"));

    // Expected Result
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(skillsCalls.fetchSkillCharacters).toHaveBeenCalledWith(3411);
    expect(screen.getByText("Alice Main")).toBeInTheDocument();
    expect(screen.getByText("Level 5")).toBeInTheDocument();
    expect(screen.getByText("Active level 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy name" })).toBeInTheDocument();
  });

  it("should load the skill from the URL", async () => {
    // Test Action
    renderPage("?skill=3411");

    // Expected Result
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(skillsCalls.fetchSkillCharacters).toHaveBeenCalledWith(3411);
  });

  it("should say so when no visible character has the skill", async () => {
    // Test Data
    renderPage();
    await vi.waitFor(() => expect(skillsCalls.fetchSkills).toHaveBeenCalled());

    // Test Action
    fireEvent.change(screen.getByLabelText("Skill name"), { target: { value: "Doomsday" } });

    // Expected Result
    expect(await screen.findByText(/None of your visible characters/)).toBeInTheDocument();
  });
});
