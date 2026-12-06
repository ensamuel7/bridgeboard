import type { QueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import type { Board, Column, Id, Task, TaskDetail } from "@/lib/types";

// Column counts come from the server, so a change seen here moves a task's count and points between columns.
function recount(columns: Column[] | undefined, before: Task | undefined, after: Task | undefined): Column[] | undefined {
  if (!columns) return columns;

  return columns.map((c) => {
    let { taskCount, totalPoints } = c;

    if (before && before.columnId === c.id) {
      taskCount -= 1;
      totalPoints -= before.points ?? 0;
    }

    if (after && after.columnId === c.id) {
      taskCount += 1;
      totalPoints += after.points ?? 0;
    }

    return taskCount === c.taskCount && totalPoints === c.totalPoints ? c : { ...c, taskCount: Math.max(0, taskCount), totalPoints: Math.max(0, totalPoints) };
  });
}

// Returns false when the board is loaded but the task is not among its loaded pages, so the caller can refetch instead.
export function upsertBoardTask(queries: QueryClient, task: Task, options: { knownOnly?: boolean } = {}): boolean {
  let known = true;

  queries.setQueryData<Board>(keys.board(task.boardId), (board) => {
    if (!board) return board;

    const tasks = board.tasks ?? [];
    const before = tasks.find((t) => t.id === task.id);

    if (!before && options.knownOnly) {
      known = false;
      return board;
    }

    const after = before ? { ...before, ...task } : task;
    const next = before ? tasks.map((t) => (t.id === task.id ? after : t)) : [...tasks, task];

    return { ...board, tasks: next, columns: recount(board.columns, before, after) };
  });

  queries.setQueryData<TaskDetail>(keys.task(task.id), (detail) => (detail ? { ...detail, ...task } : detail));
  return known;
}

export function replaceBoardTask(queries: QueryClient, boardId: Id, oldId: Id, task: Task) {
  queries.setQueryData<Board>(keys.board(boardId), (board) => {
    if (!board) return board;

    const before = board.tasks?.find((t) => t.id === oldId);
    const tasks = (board.tasks ?? []).filter((t) => t.id !== task.id).map((t) => (t.id === oldId ? task : t));

    return { ...board, tasks, columns: recount(board.columns, before, task) };
  });
}

export function removeBoardTask(queries: QueryClient, boardId: Id, taskId: Id) {
  queries.setQueryData<Board>(keys.board(boardId), (board) => {
    if (!board) return board;

    const before = board.tasks?.find((t) => t.id === taskId);

    return { ...board, tasks: (board.tasks ?? []).filter((t) => t.id !== taskId), columns: recount(board.columns, before, undefined) };
  });
}

// Adds a further page of a column's tasks, skipping any already here from a move or a live update.
export function mergeColumnPage(queries: QueryClient, boardId: Id, columnId: Id, page: number, tasks: Task[]) {
  queries.setQueryData<Board>(keys.board(boardId), (board) => {
    if (!board) return board;

    const have = new Set((board.tasks ?? []).map((t) => t.id));
    const added = tasks.filter((t) => !have.has(t.id));

    return { ...board, tasks: [...(board.tasks ?? []), ...added], loadedPages: { ...board.loadedPages, [columnId]: page } };
  });
}

export function findTask(queries: QueryClient, boardId: Id, taskId: Id): Task | undefined {
  return queries.getQueryData<Board>(keys.board(boardId))?.tasks?.find((t) => t.id === taskId);
}
