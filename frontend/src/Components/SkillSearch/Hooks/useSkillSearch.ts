// React
import { useEffect, useState } from "react";

// Third Party
import { keepPreviousData, useQuery } from "@tanstack/react-query";

// AA Skillfarm
import { searchSkills, SKILL_SEARCH_MIN_LENGTH, skillsQueryKeys } from "@/Api/calls/skills";

/** Returns `value` once it has not changed for `delay` milliseconds. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/** Searches the skills of the visible characters, from the minimum length on. */
export function useSkillSearch(query: string) {
  const text = query.trim();
  return useQuery({
    queryKey: skillsQueryKeys.search(text),
    queryFn: () => searchSkills(text),
    enabled: text.length >= SKILL_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
  });
}
