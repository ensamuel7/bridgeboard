import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type GoalInput } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Id } from "@/lib/types";

export function useGoals(team: Id) {
  return useQuery({ queryKey: keys.goals(team), queryFn: () => api.goals.list(team), enabled: team > 0 });
}

export function useGoal(goal: Id) {
  return useQuery({ queryKey: keys.goal(goal), queryFn: () => api.goals.get(goal), enabled: goal > 0 });
}

export function useSaveGoal(team: Id, goal?: Id) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: (input: GoalInput & { title: string }) => (goal ? api.goals.update(goal, input) : api.goals.create(team, input)),
    onSuccess: (saved) => {
      void queries.invalidateQueries({ queryKey: keys.goals(team) });
      void queries.invalidateQueries({ queryKey: keys.goal(saved.id) });
      void queries.invalidateQueries({ queryKey: keys.boards(team) });
      toast.success(goal ? "Goal saved" : `Created ${saved.title}`);
    },
    onError: toastError,
  });
}

export function useDeleteGoal(team: Id, goal: Id) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: () => api.goals.remove(goal),
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.goals(team) });
      toast.success("Goal deleted");
    },
    onError: toastError,
  });
}
