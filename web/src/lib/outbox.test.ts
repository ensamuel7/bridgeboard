import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  move: vi.fn(),
  comment: vi.fn(),
  userId: 1 as number | null,
}));

vi.mock("@/lib/api", () => {
  class ApiError extends Error {
    constructor(
      public status: number,
      body: { message: string },
    ) {
      super(body.message);
    }
  }
  class OfflineError extends Error {}

  return {
    ApiError,
    OfflineError,
    probe: vi.fn(async () => true),
    watchReachability: vi.fn(),
    api: { tasks: { create: calls.create, update: calls.update, move: calls.move, comment: calls.comment } },
  };
});

vi.mock("@/lib/session", () => ({ session: { userId: () => calls.userId } }));

function memoryStorage() {
  const items = new Map<string, string>();

  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

async function load() {
  vi.resetModules();

  const { outbox } = await import("@/lib/outbox");
  const { ApiError, OfflineError } = await import("@/lib/api");

  return { outbox, ApiError, OfflineError };
}

function goOnline(online: boolean) {
  vi.stubGlobal("navigator", { onLine: online });
}

describe("outbox", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.stubGlobal("localStorage", memoryStorage());
    goOnline(true);
    calls.userId = 1;
    calls.create.mockReset();
    calls.update.mockReset();
    calls.move.mockReset();
    calls.comment.mockReset();
  });

  it("sends straight away when online with nothing queued", async () => {
    const { outbox } = await load();
    calls.update.mockResolvedValue({ id: 7, title: "Saved" });

    const saved = await outbox.perform({ kind: "updateTask", taskId: 7, changes: { title: "Saved" } });

    expect(saved).toEqual({ id: 7, title: "Saved" });
    expect(calls.update).toHaveBeenCalledWith(7, { title: "Saved" });
    expect(outbox.status().pending).toBe(0);
  });

  it("queues offline, resolves with nothing and survives a reload", async () => {
    goOnline(false);
    const first = await load();

    const result = await first.outbox.perform({ kind: "updateTask", taskId: 7, changes: { title: "Offline" } });

    expect(result).toBeUndefined();
    expect(calls.update).not.toHaveBeenCalled();
    expect(first.outbox.status().pending).toBe(1);

    const reloaded = await load();
    expect(reloaded.outbox.status().pending).toBe(1);
  });

  it("queues instead of throwing when the server can't be reached", async () => {
    const { outbox, OfflineError } = await load();
    calls.update.mockRejectedValue(new OfflineError());

    await expect(outbox.perform({ kind: "updateTask", taskId: 7, changes: { title: "x" } })).resolves.toBeUndefined();
    expect(outbox.status()).toMatchObject({ pending: 1, online: false });
  });

  it("throws a rejection from the server so the caller can roll back", async () => {
    const { outbox, ApiError } = await load();
    calls.update.mockRejectedValue(new ApiError(422, { message: "Nope" }));

    await expect(outbox.perform({ kind: "updateTask", taskId: 7, changes: { title: "x" } })).rejects.toThrow("Nope");
    expect(outbox.status().pending).toBe(0);
  });

  it("points later queued changes to a task created offline at its real id", async () => {
    goOnline(false);
    const { outbox } = await load();

    await outbox.perform({ kind: "createTask", boardId: 3, tempId: -100, input: { title: "New", clientId: "c1" } });
    await outbox.perform({ kind: "updateTask", taskId: -100, changes: { title: "Renamed" } });
    await outbox.perform({ kind: "moveTask", taskId: -100, input: { columnId: 9, position: 2048 } });
    await outbox.perform({ kind: "comment", taskId: -100, body: "Hi", clientId: "c2" });

    goOnline(true);
    calls.create.mockResolvedValue({ id: 42 });
    await outbox.flush();

    expect(calls.create).toHaveBeenCalledWith(3, { title: "New", clientId: "c1" });
    expect(calls.update).toHaveBeenCalledWith(42, { title: "Renamed" });
    expect(calls.move).toHaveBeenCalledWith(42, { columnId: 9, position: 2048, confirmed: true });
    expect(calls.comment).toHaveBeenCalledWith(42, "Hi", "c2");
    expect(outbox.status()).toMatchObject({ pending: 0, syncing: false });
  });

  it("reports a change the server refuses and carries on with the rest", async () => {
    goOnline(false);
    const { outbox, ApiError } = await load();
    const failures: string[] = [];
    const synced = vi.fn();

    outbox.onFailure((message) => failures.push(message));
    outbox.onSynced(synced);
    await outbox.perform({ kind: "updateTask", taskId: 1, changes: { title: "a" } });
    await outbox.perform({ kind: "updateTask", taskId: 2, changes: { title: "b" } });

    calls.update.mockRejectedValueOnce(new ApiError(404, { message: "Task was deleted" })).mockResolvedValueOnce({ id: 2 });
    await outbox.flush();

    expect(failures).toEqual(["Task was deleted"]);
    expect(calls.update).toHaveBeenCalledTimes(2);
    expect(outbox.status().pending).toBe(0);
    expect(synced).toHaveBeenCalledOnce();
  });

  it("keeps the queue when the network drops mid-sync", async () => {
    goOnline(false);
    const { outbox, OfflineError } = await load();

    await outbox.perform({ kind: "updateTask", taskId: 1, changes: { title: "a" } });
    calls.update.mockRejectedValue(new OfflineError());
    await outbox.flush();

    expect(outbox.status()).toMatchObject({ pending: 1, online: false, syncing: false });
  });

  it("never sends changes another user queued on this browser", async () => {
    goOnline(false);
    const { outbox } = await load();

    await outbox.perform({ kind: "updateTask", taskId: 1, changes: { title: "theirs" } });
    calls.userId = 2;
    await outbox.flush();

    expect(calls.update).not.toHaveBeenCalled();
    expect(outbox.status().pending).toBe(0);
  });
});
