import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { useSelectedTeamId } from "@/lib/session";

export function useTeams() {
  return useQuery({ queryKey: keys.teams, queryFn: api.teams.list });
}

export function useCurrentTeam() {
  const teams = useTeams();
  const selected = useSelectedTeamId();
  const list = teams.data ?? [];
  const team = list.find((t) => t.id === selected) ?? list[0] ?? null;

  return { team, teams: list, isLoading: teams.isLoading };
}

export function useTeamId(): number {
  const { team } = useCurrentTeam();
  return team?.id ?? 0;
}
