import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { session } from "@/lib/session";
import type { Id } from "@/lib/types";

export function useMembers(team: Id) {
  return useQuery({ queryKey: keys.members(team), queryFn: () => api.teams.members(team), enabled: team > 0 });
}

export function useRoles(team: Id) {
  return useQuery({ queryKey: keys.roles(team), queryFn: () => api.teams.roles(team), enabled: team > 0 });
}

export function usePermissionCatalog() {
  return useQuery({ queryKey: keys.permissions, queryFn: api.teams.permissions, staleTime: Infinity });
}

export function useTeamInvitations(team: Id, enabled: boolean) {
  return useQuery({ queryKey: keys.invitations(team), queryFn: () => api.teams.invitations(team), enabled: team > 0 && enabled });
}

export function useMyInvitations() {
  return useQuery({ queryKey: keys.myInvitations, queryFn: api.me.invitations });
}

export function useTags(team: Id) {
  return useQuery({ queryKey: keys.tags(team), queryFn: () => api.tags.list(team), enabled: team > 0 });
}

export function useCreateTeam() {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: api.teams.create,
    onSuccess: (team) => {
      queries.setQueryData(keys.teams, (old: unknown[] = []) => [...old, team]);
      session.selectTeam(team.id);
      toast.success(`Created ${team.name}`);
    },
    onError: toastError,
  });
}

export function useAcceptInvitation() {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: api.me.accept,
    onSuccess: (team) => {
      void queries.invalidateQueries({ queryKey: keys.teams });
      void queries.invalidateQueries({ queryKey: keys.myInvitations });
      session.selectTeam(team.id);
      toast.success(`Joined ${team.name}`);
    },
    onError: toastError,
  });
}

// Invalidates everything under the team once a change succeeds, which keeps the many small team mutations to one line each.
export function useTeamMutation<TInput, TResult>(team: Id, fn: (input: TInput) => Promise<TResult>, success?: string) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.team(team) });
      void queries.invalidateQueries({ queryKey: keys.teams });
      if (success) toast.success(success);
    },
    onError: toastError,
  });
}
