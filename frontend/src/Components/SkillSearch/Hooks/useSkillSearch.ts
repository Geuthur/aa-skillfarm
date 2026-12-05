// Third Party
import { useQuery } from "@tanstack/react-query";

// AA Skillfarm
import { fetchSkillCharacters, fetchSkills, skillsQueryKeys } from "@/Api/calls/skills";

/** Loads the skills of all characters the user may see. */
export function useSkills() {
  return useQuery({
    queryKey: skillsQueryKeys.list,
    queryFn: fetchSkills,
  });
}

/** Loads the visible characters that have the given skill. */
export function useSkillCharacters(skillId: number | null) {
  return useQuery({
    queryKey: skillsQueryKeys.characters(skillId),
    queryFn: () => fetchSkillCharacters(skillId as number),
    enabled: skillId !== null,
  });
}
