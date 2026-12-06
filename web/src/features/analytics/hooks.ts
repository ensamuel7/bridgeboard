import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import type { Id } from "@/lib/types";

export function useAnalytics(team: Id, range?: { from: string; to: string }) {
  return useQuery({
    queryKey: keys.analytics(team, range?.from, range?.to),
    queryFn: () => api.teams.analytics(team, range),
    enabled: team > 0,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });
}
