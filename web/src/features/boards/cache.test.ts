import { beforeEach, describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import type { Board, Column, Task, TaskDetail } from "@/lib/types";
import { findTask, mergeColumnPage, removeBoardTask, replaceBoardTask, upsertBoardTask } from "@/features/boards/cache";

const BOARD = 1;

function column(id: number, taskCount: number, totalPoints: number): Column {
  return { id, boardId: BOARD, name: `Column ${id}`, color: "#000", position: id, isDone: false, requiresConfirmation: false, wipLimit: null, taskCount, totalPoints };
}

function task(id: number, columnId: number, points: number | null = null): Task {
  return { id, boardId: BOARD, columnId, points, title: `Task ${id}`, position: id * 1024 } as Task;
}

function board(): Board | undefined {
  return queries.getQueryData<Board>(keys.board(BOARD));
}

function counts() {
  return board()?.columns?.map((c) => [c.taskCount, c.totalPoints]);
}

let queries: QueryClient;

beforeEach(() => {
  queries = new QueryClient();
  queries.setQueryData<Board>(keys.board(BOARD), {
    id: BOARD,
    columns: [column(10, 2, 5), column(20, 1, 3)],
    tasks: [task(1, 10, 2), task(2, 10, 3), task(3, 20, 3)],
  } as Board);
});

describe("upsertBoardTask", () => {
  it("adds a new task and counts it in its column", () => {
    upsertBoardTask(queries, task(4, 20, 8));

    expect(findTask(queries, BOARD, 4)?.title).toBe("Task 4");
    expect(counts()).toEqual([[2, 5], [2, 11]]);
  });

  it("moves a task's count and points between columns", () => {
    upsertBoardTask(queries, { ...task(1, 20, 2) });

    expect(findTask(queries, BOARD, 1)?.columnId).toBe(20);
    expect(counts()).toEqual([[1, 3], [2, 5]]);
  });

  it("keeps fields the update didn't carry", () => {
    upsertBoardTask(queries, { id: 2, boardId: BOARD, columnId: 10, points: 5 } as Task);

    expect(findTask(queries, BOARD, 2)).toMatchObject({ title: "Task 2", points: 5 });
    expect(counts()).toEqual([[2, 7], [1, 3]]);
  });

  it("with knownOnly, leaves the board alone and says so when the task isn't loaded", () => {
    const known = upsertBoardTask(queries, task(99, 10), { knownOnly: true });

    expect(known).toBe(false);
    expect(findTask(queries, BOARD, 99)).toBeUndefined();
    expect(counts()).toEqual([[2, 5], [1, 3]]);
  });

  it("updates an open task detail too", () => {
    queries.setQueryData<TaskDetail>(keys.task(3), { ...task(3, 20, 3), comments: [] } as unknown as TaskDetail);
    upsertBoardTask(queries, { ...task(3, 20, 3), title: "Renamed" });

    expect(queries.getQueryData<TaskDetail>(keys.task(3))?.title).toBe("Renamed");
  });

  it("does nothing when the board isn't loaded", () => {
    queries.removeQueries({ queryKey: keys.board(BOARD) });

    expect(upsertBoardTask(queries, task(1, 10))).toBe(true);
    expect(board()).toBeUndefined();
  });
});

describe("replaceBoardTask", () => {
  it("swaps a draft for the saved task without counting it twice", () => {
    upsertBoardTask(queries, task(-5, 10, 1));
    replaceBoardTask(queries, BOARD, -5, task(50, 10, 1));

    expect(findTask(queries, BOARD, -5)).toBeUndefined();
    expect(findTask(queries, BOARD, 50)).toBeDefined();
    expect(counts()).toEqual([[3, 6], [1, 3]]);
  });

  it("drops the copy a live event already added, keeping one", () => {
    upsertBoardTask(queries, task(-5, 10, 1));
    upsertBoardTask(queries, task(50, 10, 1));
    replaceBoardTask(queries, BOARD, -5, task(50, 10, 1));

    expect(board()?.tasks?.filter((t) => t.id === 50)).toHaveLength(1);
    expect(findTask(queries, BOARD, -5)).toBeUndefined();
  });
});

describe("removeBoardTask", () => {
  it("removes the task and its count", () => {
    removeBoardTask(queries, BOARD, 2);

    expect(findTask(queries, BOARD, 2)).toBeUndefined();
    expect(counts()).toEqual([[1, 2], [1, 3]]);
  });

  it("never counts below zero", () => {
    queries.setQueryData<Board>(keys.board(BOARD), (b) => b && { ...b, columns: [column(10, 0, 0), column(20, 1, 3)] });
    removeBoardTask(queries, BOARD, 1);

    expect(counts()).toEqual([[0, 0], [1, 3]]);
  });
});

describe("mergeColumnPage", () => {
  it("appends a page, skipping tasks already on the board, and records the page", () => {
    mergeColumnPage(queries, BOARD, 10, 2, [task(2, 10), task(6, 10), task(7, 10)]);

    expect(board()?.tasks?.map((t) => t.id)).toEqual([1, 2, 3, 6, 7]);
    expect(board()?.loadedPages).toEqual({ 10: 2 });
  });
});
