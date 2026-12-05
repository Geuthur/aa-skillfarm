// React
import { MemoryRouter } from "react-router-dom";

// Third Party
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { useUserData } from "aa-geuthur-react";
import { NuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

// AA Skillfarm
import * as skillsCalls from "@/Api/calls/skills";
import type { SkillCharacterSchema, SkillSearchResponse } from "@/Api/schema";
import { SkillSearchPage } from "@/Pages/SkillSearchPage";

vi.mock("aa-geuthur-react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("aa-geuthur-react")>()),
  useUserData: vi.fn(),
}));

const mockUser = (canSeeOthers: boolean) =>
  vi.mocked(useUserData).mockReturnValue({
    data: {
      user: {
        user_id: 1,
        character_id: 95000001,
        character_name: "Viewer",
        corporation_id: 98000001,
        corporation_name: "Test Corp",
        is_admin: canSeeOthers,
        is_superuser: false,
        has_corp_access: false,
      },
    },
  } as unknown as ReturnType<typeof useUserData>);

vi.mock("@/Api/calls/skills", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/Api/calls/skills")>();
  return { ...actual, searchSkills: vi.fn() };
});

const buildCharacter = (overrides: Partial<SkillCharacterSchema> = {}): SkillCharacterSchema => ({
  character_id: 90000001,
  character_name: "Alice Pilot",
  corporation_name: "Test Corp",
  corporation_ticker: "TEST",
  portrait_url: "https://images.evetech.net/characters/90000001/portrait",
  owner_name: "Alice Main",
  active_level: 4,
  trained_level: 5,
  skillpoints: 256000,
  ...overrides,
});

const result: SkillSearchResponse = {
  query: "dread",
  truncated: false,
  skills: [
    { skill_id: 1, skill_name: "Amarr Dreadnought", characters: [buildCharacter()] },
    {
      skill_id: 2,
      skill_name: "Minmatar Dreadnought",
      characters: [buildCharacter({ character_id: 90000002, character_name: "Bob Pilot", active_level: 3, trained_level: 3 })],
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
    vi.mocked(skillsCalls.searchSkills).mockResolvedValue(result);
    mockUser(false);
  });

  it("should show a hint and not search before three letters", async () => {
    // Test Action
    renderPage();
    fireEvent.change(screen.getByLabelText("Skill name"), { target: { value: "dr" } });

    // Expected Result
    expect(await screen.findByText(/Enter at least 3 letters/)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(skillsCalls.searchSkills).not.toHaveBeenCalled();
  });

  it("should show the characters of all matching skills grouped by skill", async () => {
    // Test Data
    renderPage();

    // Test Action
    fireEvent.change(screen.getByLabelText("Skill name"), { target: { value: "dread" } });

    // Expected Result
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(skillsCalls.searchSkills).toHaveBeenCalledWith("dread", true);
    expect(screen.queryByLabelText("Only my characters")).not.toBeInTheDocument();
    expect(screen.getByText("Amarr Dreadnought (1)")).toBeInTheDocument();
    expect(screen.getByText("Minmatar Dreadnought (1)")).toBeInTheDocument();
    expect(screen.getByText("Bob Pilot")).toBeInTheDocument();
    expect(screen.getByText("Active level 4")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Copy name" })).toHaveLength(2);
  });

  it("should search only once after typing stops", async () => {
    // Test Data
    renderPage();
    const input = screen.getByLabelText("Skill name");

    // Test Action
    fireEvent.change(input, { target: { value: "dre" } });
    fireEvent.change(input, { target: { value: "drea" } });
    fireEvent.change(input, { target: { value: "dread" } });

    // Expected Result
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(skillsCalls.searchSkills).toHaveBeenCalledTimes(1);
  });

  it("should load the search text from the URL", async () => {
    // Test Action
    renderPage("?q=dread");

    // Expected Result
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(screen.getByLabelText("Skill name")).toHaveValue("dread");
  });

  it("should say when more skills match than are shown", async () => {
    // Test Data
    vi.mocked(skillsCalls.searchSkills).mockResolvedValue({ ...result, truncated: true });

    // Test Action
    renderPage("?q=dread");

    // Expected Result
    expect(await screen.findByText(/Only the first 2 matching skills are shown/)).toBeInTheDocument();
  });

  it("should say so when no character has a matching skill", async () => {
    // Test Data
    vi.mocked(skillsCalls.searchSkills).mockResolvedValue({ query: "doomsday", truncated: false, skills: [] });

    // Test Action
    renderPage("?q=doomsday");

    // Expected Result
    expect(await screen.findByText(/None of your characters has/)).toBeInTheDocument();
  });

  it("should search only own characters by default and all visible ones after switching", async () => {
    // Test Data
    mockUser(true);
    renderPage("?q=dread");
    expect(await screen.findByText("Alice Pilot")).toBeInTheDocument();
    expect(skillsCalls.searchSkills).toHaveBeenLastCalledWith("dread", true);
    const toggle = screen.getByLabelText("Only my characters");
    expect(toggle).toBeChecked();

    // Test Action
    fireEvent.click(toggle);

    // Expected Result
    await vi.waitFor(() => expect(skillsCalls.searchSkills).toHaveBeenLastCalledWith("dread", false));
    expect(screen.getByLabelText("Only my characters")).not.toBeChecked();
  });
});
