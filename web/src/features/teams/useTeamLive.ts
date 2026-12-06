import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import { withLive, type Kicked, type LiveEvent } from "@/lib/live";
import type { Id, Team } from "@/lib/types";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { session } from "@/lib/session";
import { useMe } from "@/features/auth/useMe";

// Goals, sprints and the list of boards change for the whole team, so the app listens on the team's channel while it is open.
export function useTeamLive(teamId: Id) {
  const queries = useQueryClient();
  const { data: me } = useMe();
  const navigate = useNavigate();

  useEffect(() => {
    if (!teamId || !me) return;

    // Removed from the team, or the team is gone: forget what was cached for it and move to another team, or to the no-team screen.
    const leaveTeam = async (id: Id, reason: Kicked["reason"]) => {
      const name = queries.getQueryData<Team[]>(keys.teams)?.find((t) => t.id === id)?.name ?? "the team";

      queries.removeQueries({ queryKey: keys.team(id) });
      queries.removeQueries({ queryKey: ["board"] });
      queries.removeQueries({ queryKey: ["task"] });
      queries.removeQueries({ queryKey: ["goal"] });

      const teams = await queries.fetchQuery({ queryKey: keys.teams, queryFn: api.teams.list, staleTime: 0 }).catch(() => [] as Team[]);
      const next = teams.find((t) => t.id !== id);

      if (next) session.selectTeam(next.id);

      navigate("/week");
      toast.warning(reason === "team-deleted" ? `${name} was deleted` : `You were removed from ${name}`);
    };

    return withLive((socket) => {
      const channel = socket.channel("teams", `private-teams.${teamId}`);
      const theirs = (e: LiveEvent<unknown>) => e.actorId !== me.id;

      const stops = [
        channel.on("goal.updated", (e) => {
          if (!theirs(e)) return;
          void queries.invalidateQueries({ queryKey: keys.goals(teamId) });
          void queries.invalidateQueries({ queryKey: keys.goal(e.data.id) });
        }),
        channel.on("sprint.updated", (e) => {
          if (!theirs(e)) return;
          void queries.invalidateQueries({ queryKey: keys.sprints(teamId) });
          void queries.invalidateQueries({ queryKey: ["me", "week"] });
        }),
        channel.on("board.updated", (e) => {
          if (theirs(e)) void queries.invalidateQueries({ queryKey: keys.boards(teamId) });
        }),
        channel.on("__kicked__", (kick) => void leaveTeam(teamId, kick.reason)),
      ];

      const join = () => void channel.subscribe().catch(() => undefined);
      const offOpen = socket.onOpen(join);

      if (socket.state.get() === "open") join();

      return () => {
        stops.forEach((stop) => stop());
        offOpen();
        channel.unsubscribe().catch(() => undefined);
      };
    });
  }, [teamId, me, queries, navigate]);
}
