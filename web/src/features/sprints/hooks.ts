import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type SprintInput } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Id, Sprint } from "@/lib/types";

export function useSprints(team: Id) {
  return useQuery({ queryKey: keys.sprints(team), queryFn: () => api.sprints.list(team), enabled: team > 0 });
}

export function activeSprint(sprints: Sprint[]): Sprint | undefined {
  return sprints.find((s) => s.status === "active");
}

// Sprints change which tasks a board and a week show, so every change refreshes those too.
function useSprintMutation<TInput, TResult>(team: Id, fn: (input: TInput) => Promise<TResult>, success?: string) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.sprints(team) });
      void queries.invalidateQueries({ queryKey: ["board"] });
      void queries.invalidateQueries({ queryKey: ["me", "week"] });
      if (success) toast.success(success);
    },
    onError: toastError,
  });
}

export function useSaveSprint(team: Id, sprint?: Sprint) {
  return useSprintMutation(
    team,
    (input: SprintInput) => (sprint ? api.sprints.update(sprint.id, input) : api.sprints.create(team, input)),
    sprint ? "Sprint saved" : "Sprint created",
  );
}

export function useCompleteSprint(team: Id, sprint: Sprint) {
  return useSprintMutation(team, (moveTo: Id | null) => api.sprints.complete(sprint.id, moveTo), `Completed ${sprint.name}`);
}

export function useDeleteSprint(team: Id, sprint: Sprint) {
  return useSprintMutation(team, () => api.sprints.remove(sprint.id), `Deleted ${sprint.name}`);
}
