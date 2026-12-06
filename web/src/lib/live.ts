import { channels, client, connect, keepalive, reconnection } from "@livething/client";
import { session } from "@/lib/session";
import type { Id, Task } from "@/lib/types";

// Savy sends notifications under Laravel Echo's event name, so either client hears them.
export const NOTIFICATION_EVENT = "Illuminate\\Notifications\\Events\\BroadcastNotificationCreated";

export interface LiveNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  taskId: number;
  boardId: number;
}

export type BoardEvent =
  | { name: "task.created" | "task.updated" | "task.moved"; payload: Task & { actorId?: Id } }
  | { name: "task.deleted"; payload: { id: Id; actorId?: Id } }
  | { name: "board.updated"; payload: { actorId?: Id } };

interface BridgeBoardSocket {
  channels: {
    boards: {
      addressing: "dynamic";
      incoming: {
        "task.created": Task & { actorId?: Id };
        "task.updated": Task & { actorId?: Id };
        "task.moved": Task & { actorId?: Id };
        "task.deleted": { id: Id; actorId?: Id };
        "board.updated": { actorId?: Id };
      };
      outgoing: Record<string, never>;
    };
    users: {
      addressing: "dynamic";
      incoming: { [NOTIFICATION_EVENT]: LiveNotification };
      outgoing: Record<string, never>;
    };
  };
}

function liveUrl(): string {
  const configured = import.meta.env.VITE_LIVE_URL as string | undefined;

  if (configured) return configured;

  const scheme = window.location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${window.location.host}/live`;
}

function newSocket() {
  return client<BridgeBoardSocket>()(
    connect(liveUrl(), { token: () => session.token() ?? "" }),
    channels(),
    keepalive(),
    reconnection(),
  );
}

export type LiveSocket = ReturnType<typeof newSocket>;

let shared: LiveSocket | null = null;

export function liveSocket(): LiveSocket {
  if (!shared) {
    shared = newSocket();
    shared.onError(() => undefined);
    shared.connect();
  }

  return shared;
}

export function closeLive() {
  shared?.disconnect();
  shared = null;
}
