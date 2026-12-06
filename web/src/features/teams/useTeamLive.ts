import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import { withLive, type LiveEvent } from "@/lib/live";
import type { Id } from "@/lib/types";
import { useMe } from "@/features/auth/useMe";

// Goals, sprints and the list of boards change for the whole team, so the app listens on the team's channel while it is open.
export function useTeamLive(teamId: Id) {
  const queries = useQueryClient();
  const { data: me } = useMe();

  useEffect(() => {
    if (!teamId || !me) return;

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
  }, [teamId, me, queries]);
}
