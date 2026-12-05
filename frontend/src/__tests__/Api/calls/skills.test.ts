// Third Party
import { beforeEach, describe, expect, it, vi } from "vitest";

// AA Skillfarm
import { apiClient } from "@/Api/Api";
import { fetchSkillCharacters, fetchSkills, skillsQueryKeys } from "@/Api/calls/skills";

describe("skillsQueryKeys", () => {
  it("should provide the skill search keys", () => {
    expect(skillsQueryKeys.list).toEqual(["skills"]);
    expect(skillsQueryKeys.characters(3412)).toEqual(["skillCharacters", 3412]);
  });
});

describe("Skills API calls", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetchSkills should return the skill list", async () => {
    // Test Data
    const response = [{ skill_id: 3411, skill_name: "Cybernetics" }];
    vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
      data: response,
      error: undefined,
      response: new Response(),
    } as never);

    // Test Action
    const result = await fetchSkills();

    // Expected Result
    expect(result).toEqual(response);
    expect(apiClient.GET).toHaveBeenCalledWith("/skillfarm/api/skills/", {});
  });

  it("fetchSkillCharacters should call the path of the skill", async () => {
    // Test Data
    const response = { skill: { skill_id: 3411, skill_name: "Cybernetics" }, characters: [] };
    vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
      data: response,
      error: undefined,
      response: new Response(),
    } as never);

    // Test Action
    const result = await fetchSkillCharacters(3411);

    // Expected Result
    expect(result).toEqual(response);
    expect(apiClient.GET).toHaveBeenCalledWith("/skillfarm/api/skills/{skill_id}/characters/", {
      params: { path: { skill_id: 3411 } },
    });
  });
});

/** Every call of `Api/calls/skills.ts`: [name, call, fixed text]. */
const calls: [string, () => Promise<unknown>, string][] = [
  ["fetchSkills", () => fetchSkills(), "Failed to load skills"],
  ["fetchSkillCharacters", () => fetchSkillCharacters(1), "Failed to load characters with this skill"],
];

const failWith = (error: unknown) =>
  vi.spyOn(apiClient, "GET").mockResolvedValueOnce({
    data: undefined,
    error,
    response: new Response(),
  } as never);

describe("API error messages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe.each(calls)("%s", (_name, call, fixedText) => {
    it("should throw the message of the API when the request fails", async () => {
      // Test Data
      failWith({ error: "Permission Denied" });

      // Test Action & Expected Result
      await expect(call()).rejects.toThrow("Permission Denied");
    });

    it("should throw the fixed text when the API sent no message", async () => {
      // Test Data
      failWith({});

      // Test Action & Expected Result
      await expect(call()).rejects.toThrow(fixedText);
    });
  });
});
