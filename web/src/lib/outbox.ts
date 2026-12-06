import { useSyncExternalStore } from "react";
import { api, ApiError, OfflineError, probe, watchReachability, type MoveInput, type TaskChanges, type TaskInput } from "@/lib/api";
import { session } from "@/lib/session";
import type { Id } from "@/lib/types";

export type Operation =
  | { kind: "createTask"; boardId: Id; tempId: Id; input: TaskInput }
  | { kind: "updateTask"; taskId: Id; changes: TaskChanges }
  | { kind: "moveTask"; taskId: Id; input: MoveInput }
  | { kind: "comment"; taskId: Id; body: string; clientId: string };

interface Queued {
  id: string;
  op: Operation;
  queuedAt: number;
  userId: number | null;
}

interface Status {
  online: boolean;
  syncing: boolean;
  pending: number;
}

const STORAGE_KEY = "bridgeboard.outbox";
const listeners = new Set<() => void>();
const failureListeners = new Set<(message: string) => void>();

let queue: Queued[] = load();
let status: Status = { online: typeof navigator === "undefined" ? true : navigator.onLine, syncing: false, pending: queue.length };
let afterSync: () => void = () => undefined;

// Ids the server gave tasks that were created offline, so later queued changes reach the real row.
const realIds = new Map<Id, Id>();

function load(): Queued[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as Queued[];
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Storage full or refused: the queue still lives for this tab.
  }

  setStatus({ pending: queue.length });
}

function setStatus(next: Partial<Status>) {
  status = { ...status, ...next };
  listeners.forEach((listener) => listener());
}

function resolveId(id: Id): Id {
  return realIds.get(id) ?? id;
}

async function send(op: Operation) {
  switch (op.kind) {
    case "createTask": {
      const task = await api.tasks.create(op.boardId, op.input);
      realIds.set(op.tempId, task.id);
      queue = queue.map((q) => ("taskId" in q.op && q.op.taskId === op.tempId ? { ...q, op: { ...q.op, taskId: task.id } } : q));
      return task;
    }
    case "updateTask":
      return api.tasks.update(resolveId(op.taskId), op.changes);
    case "moveTask":
      return api.tasks.move(resolveId(op.taskId), { ...op.input, confirmed: true });
    case "comment":
      return api.tasks.comment(resolveId(op.taskId), op.body, op.clientId);
  }
}

function enqueue(op: Operation) {
  queue = [...queue, { id: crypto.randomUUID?.() ?? String(Date.now()), op, queuedAt: Date.now(), userId: session.userId() }];
  save();
}

// Only the signed-in user's own changes are ever sent; anything queued by someone else on this browser is dropped.
function dropOthers() {
  const me = session.userId();
  const mine = queue.filter((q) => q.userId === me);

  if (mine.length !== queue.length) {
    queue = mine;
    save();
  }
}

export const outbox = {
  // Sends now when it can; queues it when the network is not there, so the caller can keep its optimistic change.
  async perform<T>(op: Operation): Promise<T | undefined> {
    if (queue.length > 0 || !navigator.onLine) {
      enqueue(op);
      return undefined;
    }

    try {
      return (await send(op)) as T;
    } catch (error) {
      if (!(error instanceof OfflineError)) throw error;

      setStatus({ online: false });
      enqueue(op);
      scheduleRetry();
      return undefined;
    }
  },

  async flush() {
    dropOthers();

    if (status.syncing || queue.length === 0) return;

    setStatus({ syncing: true });

    while (queue.length > 0) {
      const next = queue[0];

      try {
        await send(next.op);
        retryDelay = firstRetry;
        setStatus({ online: true });
      } catch (error) {
        if (error instanceof OfflineError) {
          setStatus({ online: false, syncing: false });
          scheduleRetry();
          return;
        }

        const message = error instanceof ApiError ? error.message : "A change could not be synced.";
        failureListeners.forEach((listener) => listener(message));
      }

      queue = queue.slice(1);
      save();
    }

    setStatus({ syncing: false });
    afterSync();
  },

  clear() {
    queue = [];
    save();
    setStatus({ syncing: false });
  },

  onSynced(callback: () => void) {
    afterSync = callback;
  },

  onFailure(listener: (message: string) => void) {
    failureListeners.add(listener);
    return () => failureListeners.delete(listener);
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  status: () => status,
};

// The browser's online event only covers the network going away. A server that is down or restarting looks the same from
// here, so retry on a backoff, and as soon as the tab is looked at again.
const firstRetry = 2_000;
let retryDelay = firstRetry;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleRetry() {
  if (retryTimer || typeof window === "undefined") return;

  retryTimer = setTimeout(() => {
    retryTimer = undefined;
    retryDelay = Math.min(retryDelay * 2, 30_000);
    void attempt();
  }, retryDelay);
}

// With work queued, sending it is the test; with nothing queued, a cheap request asks whether the server is back.
async function attempt() {
  if (queue.length > 0) {
    await outbox.flush();
    return;
  }

  if (!status.online && !(await probe())) scheduleRetry();
}

function retryNow() {
  clearTimeout(retryTimer);
  retryTimer = undefined;
  void attempt();
}

function reachable(up: boolean) {
  if (up === status.online) return;

  if (up) {
    retryDelay = firstRetry;
    clearTimeout(retryTimer);
    retryTimer = undefined;
    setStatus({ online: true });
    if (queue.length > 0) void outbox.flush();
    return;
  }

  setStatus({ online: false });
  scheduleRetry();
}

if (typeof window !== "undefined") {
  watchReachability(reachable);
  window.addEventListener("online", retryNow);
  window.addEventListener("offline", () => reachable(false));
  window.addEventListener("focus", retryNow);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") retryNow();
  });

  if (queue.length > 0) scheduleRetry();
}

export function useOutboxStatus() {
  return useSyncExternalStore(outbox.subscribe, outbox.status);
}
