import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { withLive, NOTIFICATION_EVENT, type LiveNotification } from "@/lib/live";
import type { AppNotification, NotificationList, NotificationType } from "@/lib/types";
import { useMe } from "@/features/auth/useMe";

export function useNotifications() {
  return useQuery({ queryKey: keys.notifications, queryFn: api.me.notifications, refetchInterval: 120_000 });
}

export function taskLink(n: { taskId: number; boardId: number }) {
  return `/boards/${n.boardId}?task=${n.taskId}`;
}

function markLocally(list: NotificationList | undefined, id: string | null): NotificationList | undefined {
  if (!list) return list;

  const now = Math.floor(Date.now() / 1000);
  const items = list.items.map((n) => (id === null || n.id === id ? { ...n, readAt: n.readAt || now } : n));

  return { unread: items.filter((n) => !n.readAt).length, items };
}

export function useMarkRead() {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: (id: string | null) => (id ? api.me.readNotification(id) : api.me.readAllNotifications()),
    onMutate: (id) => queries.setQueryData<NotificationList>(keys.notifications, (list) => markLocally(list, id)),
    onError: (error) => {
      toastError(error);
      void queries.invalidateQueries({ queryKey: keys.notifications });
    },
  });
}

function fromLive(n: LiveNotification): AppNotification {
  return {
    id: n.id,
    type: n.type as NotificationType,
    data: { title: n.title, body: n.body, taskId: n.taskId, boardId: n.boardId },
    readAt: 0,
    createdAt: Math.floor(Date.now() / 1000),
  };
}

// Listens on the user's own channel for the app's lifetime: each notification is toasted and counted on the bell.
export function useNotificationsLive() {
  const queries = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useMe();

  useEffect(() => {
    if (!me) return;

    return withLive((socket) => {
      const channel = socket.channel("users", `private-users.${me.id}`);

      const stop = channel.on(NOTIFICATION_EVENT, (n) => {
        queries.setQueryData<NotificationList>(keys.notifications, (list) =>
          list ? { unread: list.unread + 1, items: [fromLive(n), ...list.items.filter((i) => i.id !== n.id)].slice(0, 50) } : list,
        );
        toast(n.title, { description: n.body, action: { label: "Open", onClick: () => navigate(taskLink(n)) } });
      });

      const join = () => {
        channel
          .subscribe()
          .then(() => void queries.invalidateQueries({ queryKey: keys.notifications }))
          .catch(() => undefined);
      };

      const offOpen = socket.onOpen(join);

      if (socket.state.get() === "open") join();

      return () => {
        stop();
        offOpen();
        channel.unsubscribe().catch(() => undefined);
      };
    });
  }, [me, queries, navigate]);
}
