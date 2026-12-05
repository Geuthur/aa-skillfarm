// Third Party
import { beforeEach, describe, expect, it, vi } from "vitest";

// AA Skillfarm
import { apiClient } from "@/Api/Api";
import { searchSkills, skillsQueryKeys } from "@/Api/calls/skills";

describe("skillsQueryKeys", () => {
  it("should provide the skill search key", () => {
    expect(skillsQueryKeys.search("dread", true)).toEqual(["skillSearch", "dread", true]);
  });
});

describe("Skills API calls", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("searchSkills should send the search text", async () => {
    // Test Data
    const response = { query: "dread", skills: [], truncated: false };
    vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
      data: response,
      error: undefined,
      response: new Response(),
    } as never);

    // Test Action
    const result = await searchSkills("dread");

    // Expected Result
    expect(result).toEqual(response);
    expect(apiClient.GET).toHaveBeenCalledWith("/skillfarm/api/skills/search/", {
      params: { query: { q: "dread", only_own: true } },
    });
  });

  it("searchSkills should throw the message of the API when the request fails", async () => {
    // Test Data
    vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
      data: undefined,
      error: { error: "Permission Denied" },
      response: new Response(),
    } as never);

    // Test Action & Expected Result
    await expect(searchSkills("dread")).rejects.toThrow("Permission Denied");
  });

  it("searchSkills should throw the fixed text when the API sent no message", async () => {
    // Test Data
    vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
      data: undefined,
      error: {},
      response: new Response(),
    } as never);

    // Test Action & Expected Result
    await expect(searchSkills("dread")).rejects.toThrow("Failed to search skills");
  });
});
