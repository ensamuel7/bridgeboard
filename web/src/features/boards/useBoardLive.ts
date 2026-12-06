import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import { liveSocket } from "@/lib/live";
import type { Id, Task } from "@/lib/types";
import { removeBoardTask, upsertBoardTask } from "@/features/boards/cache";
import { useMe } from "@/features/auth/useMe";

// Joins the board's channel so other people's changes appear without a refresh; returns whether it is joined.
export function useBoardLive(boardId: Id): boolean {
  const queries = useQueryClient();
  const { data: me } = useMe();
  const [joined, setJoined] = useState(false);

  useEffect(() => {
    if (!boardId || !me) return;

    const socket = liveSocket();
    const channel = socket.channel("boards", `private-boards.${boardId}`);
    const mine = (payload: { actorId?: Id }) => payload.actorId === me.id;

    const onTask = (task: Task & { actorId?: Id }) => {
      if (!mine(task)) upsertBoardTask(queries, task);
    };

    const stops = [
      channel.on("task.created", onTask),
      channel.on("task.updated", onTask),
      channel.on("task.moved", onTask),
      channel.on("task.deleted", (payload) => {
        if (!mine(payload)) removeBoardTask(queries, boardId, payload.id);
      }),
      channel.on("board.updated", (payload) => {
        if (!mine(payload)) void queries.invalidateQueries({ queryKey: keys.board(boardId) });
      }),
    ];

    // Each time the socket opens, a reconnect included, whatever changed meanwhile was missed: refetch once.
    const join = () => {
      channel
        .subscribe()
        .then(() => {
          setJoined(true);
          void queries.invalidateQueries({ queryKey: keys.board(boardId) });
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
  }, [boardId, me, queries]);

  return joined;
}
