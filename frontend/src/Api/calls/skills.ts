// Third Party
import { apiErrorMessage } from "aa-geuthur-react";

// AA Skillfarm
import { apiClient } from "@/Api/Api";
import type { SkillCharactersResponse, SkillOptionSchema } from "@/Api/schema";

const API_BASE = "/skillfarm/api";

/** Query keys of the skill search: the skill list and the characters of one skill. */
export const skillsQueryKeys = {
  list: ["skills"] as const,
  characters: (skillId: number | null) => ["skillCharacters", skillId] as const,
};

export async function fetchSkills(): Promise<SkillOptionSchema[]> {
  const { data, error } = await apiClient.GET(`${API_BASE}/skills/`, {});
  if (error || !data) {
    throw new Error(apiErrorMessage(error, "Failed to load skills"));
  }
  return data as SkillOptionSchema[];
}

export async function fetchSkillCharacters(skillId: number): Promise<SkillCharactersResponse> {
  const { data, error } = await apiClient.GET(`${API_BASE}/skills/{skill_id}/characters/`, {
    params: { path: { skill_id: skillId } },
  });
  if (error || !data) {
    throw new Error(apiErrorMessage(error, "Failed to load characters with this skill"));
  }
  return data as SkillCharactersResponse;
}
