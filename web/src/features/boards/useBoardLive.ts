import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import { withLive, type LiveEvent } from "@/lib/live";
import type { Comment, Id, Task, TaskDetail } from "@/lib/types";
import { removeBoardTask, upsertBoardTask } from "@/features/boards/cache";
import { useMe } from "@/features/auth/useMe";

// Joins the board's channel so other people's changes appear without a refresh; returns whether it is joined.
export function useBoardLive(boardId: Id): boolean {
  const queries = useQueryClient();
  const { data: me } = useMe();
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    if (!boardId || !me) return;

    return withLive((socket) => {
      const channel = socket.channel("boards", `private-boards.${boardId}`);
      const mine = (e: LiveEvent<unknown>) => e.actorId === me.id;
      const refetch = () => void queries.invalidateQueries({ queryKey: keys.board(boardId) });

      // A change to a task beyond the loaded pages cannot be placed here, so the board is fetched again instead.
      const onChanged = (e: LiveEvent<Task>) => {
        if (mine(e)) return;
        if (!upsertBoardTask(queries, e.data, { knownOnly: true })) refetch();
        void queries.invalidateQueries({ queryKey: keys.activity(e.data.id) });
      };

      const onComment = (e: LiveEvent<Comment>) => {
        if (mine(e)) return;

        queries.setQueryData<TaskDetail>(keys.task(e.data.taskId), (d) =>
          d && !d.comments.some((c) => c.id === e.data.id) ? { ...d, comments: [...d.comments, e.data], commentCount: d.commentCount + 1 } : d,
        );
        void queries.invalidateQueries({ queryKey: keys.activity(e.data.taskId) });
      };

      const stops = [
        channel.on("task.created", (e) => {
          if (!mine(e)) upsertBoardTask(queries, e.data);
        }),
        channel.on("task.updated", onChanged),
        channel.on("task.moved", onChanged),
        channel.on("task.deleted", (e) => {
          if (!mine(e)) removeBoardTask(queries, boardId, e.data.id);
        }),
        channel.on("comment.created", onComment),
        channel.on("board.updated", (e) => {
          if (!mine(e)) refetch();
        }),
      ];

      // Each time the socket opens, a reconnect included, whatever changed meanwhile was missed: refetch once.
      const join = () => {
        channel
          .subscribe()
          .then(() => {
            setJoined(true);
            refetch();
          })
          .catch(() => setJoined(false));
      };

      const offOpen = socket.onOpen(join);
      const offClose = socket.onClose(() => setJoined(false));

      if (socket.state.get() === "open") join();

      return () => {
        setJoined(false);
        stops.forEach((stop) => stop());
        offOpen();
        offClose();
        channel.unsubscribe().catch(() => undefined);
      };
    });
  }, [boardId, me, queries]);

  return joined;
}
