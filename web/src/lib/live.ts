import { channels, client, connect, keepalive, reconnection } from "@livething/client";
import { api } from "@/lib/api";
import { session } from "@/lib/session";
import type { Comment, Id, Task } from "@/lib/types";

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

export interface Kicked {
  reason: "removed" | "team-deleted";
}

export interface LiveEvent<T> {
  actorId: Id;
  data: T;
}

interface BridgeBoardSocket {
  channels: {
    boards: {
      addressing: "dynamic";
      incoming: {
        "task.created": LiveEvent<Task>;
        "task.updated": LiveEvent<Task>;
        "task.moved": LiveEvent<Task>;
        "task.deleted": LiveEvent<{ id: Id; boardId: Id }>;
        "comment.created": LiveEvent<Comment>;
        "board.updated": LiveEvent<unknown>;
      };
      outgoing: Record<string, never>;
    };
    teams: {
      addressing: "dynamic";
      incoming: {
        "goal.updated": LiveEvent<{ id: Id }>;
        "sprint.updated": LiveEvent<{ id: Id }>;
        "board.updated": LiveEvent<unknown>;
        __kicked__: Kicked;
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

// Where to connect comes from the server, which knows how live updates are routed in each place it runs.
async function liveUrl(): Promise<string> {
  const configured = import.meta.env.VITE_LIVE_URL as string | undefined;

  if (configured) return configured;

  try {
    const response = await fetch("/api/config", { cache: "no-store" });
    const config = (await response.json()) as { liveUrl?: string };
    if (response.ok && config.liveUrl) return config.liveUrl;
  } catch {
    // Fall back to the conventional address below.
  }

  const scheme = window.location.protocol === "https:" ? "wss" : "ws";
  return `${scheme}://${window.location.host}/live`;
}

function newSocket(url: string) {
  return client<BridgeBoardSocket>()(connect(url, { token: () => session.token() ?? "" }), channels(), keepalive(), reconnection());
}

export type LiveSocket = ReturnType<typeof newSocket>;

let shared: Promise<LiveSocket> | null = null;

export function liveSocket(): Promise<LiveSocket> {
  if (!shared) {
    shared = liveUrl().then((url) => {
      const socket = newSocket(url);
      socket.onError(() => undefined);
      socket.onClose(checkStillSignedIn);
      socket.connect();
      return socket;
    });
  }

  return shared;
}

let lastCheck = 0;

// The server closes the sockets of a revoked token, or of other sessions after a password change. Asking /me settles which it was:
// a 401 there signs this browser out through the usual clean-up, and anything else is an ordinary drop that reconnects.
function checkStillSignedIn() {
  if (!session.token() || Date.now() - lastCheck < 5000) return;

  lastCheck = Date.now();
  void api.me.get().catch(() => undefined);
}

// Runs setup once the socket exists and returns the cleanup, which also covers unmounting before it got that far.
export function withLive(setup: (socket: LiveSocket) => () => void): () => void {
  let cancelled = false;
  let cleanup = () => undefined as void;

  void liveSocket().then((socket) => {
    if (!cancelled) cleanup = setup(socket);
  });

  return () => {
    cancelled = true;
    cleanup();
  };
}

export function closeLive() {
  void shared?.then((socket) => socket.disconnect());
  shared = null;
}
