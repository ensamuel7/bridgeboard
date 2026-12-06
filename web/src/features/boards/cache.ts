import type { QueryClient } from "@tanstack/react-query";
import { keys } from "@/lib/keys";
import type { Board, Id, Task, TaskDetail } from "@/lib/types";

export function upsertBoardTask(queries: QueryClient, task: Task) {
  queries.setQueryData<Board>(keys.board(task.boardId), (board) => {
    if (!board) return board;

    const tasks = board.tasks ?? [];
    const exists = tasks.some((t) => t.id === task.id);

    return { ...board, tasks: exists ? tasks.map((t) => (t.id === task.id ? { ...t, ...task } : t)) : [...tasks, task] };
  });

  queries.setQueryData<TaskDetail>(keys.task(task.id), (detail) => (detail ? { ...detail, ...task } : detail));
}

export function replaceBoardTask(queries: QueryClient, boardId: Id, oldId: Id, task: Task) {
  queries.setQueryData<Board>(keys.board(boardId), (board) =>
    board ? { ...board, tasks: (board.tasks ?? []).map((t) => (t.id === oldId ? task : t)) } : board,
  );
}

export function removeBoardTask(queries: QueryClient, boardId: Id, taskId: Id) {
  queries.setQueryData<Board>(keys.board(boardId), (board) =>
    board ? { ...board, tasks: (board.tasks ?? []).filter((t) => t.id !== taskId) } : board,
  );
}

export function findTask(queries: QueryClient, boardId: Id, taskId: Id): Task | undefined {
  return queries.getQueryData<Board>(keys.board(boardId))?.tasks?.find((t) => t.id === taskId);
}
