// Third Party
import { apiErrorMessage } from "aa-geuthur-react";

// AA Skillfarm
import { apiClient } from "@/Api/Api";
import type { SkillSearchResponse } from "@/Api/schema";

const API_BASE = "/skillfarm/api";

/** Minimum length of the search text; the API rejects shorter texts. */
export const SKILL_SEARCH_MIN_LENGTH = 3;

/** Query keys of the skill search. */
export const skillsQueryKeys = {
  search: (query: string, onlyOwn: boolean) => ["skillSearch", query, onlyOwn] as const,
};

export async function searchSkills(query: string, onlyOwn = true): Promise<SkillSearchResponse> {
  const { data, error } = await apiClient.GET(`${API_BASE}/skills/search/`, {
    params: { query: { q: query, only_own: onlyOwn } },
  });
  if (error || !data) {
    throw new Error(apiErrorMessage(error, "Failed to search skills"));
  }
  return data as SkillSearchResponse;
}
