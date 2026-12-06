import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type MoveInput, type TaskChanges, type TaskInput } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { outbox } from "@/lib/outbox";
import type { Board, Comment, Id, Task, TaskDetail, User } from "@/lib/types";
import { uuid } from "@/lib/utils";
import { findTask, removeBoardTask, replaceBoardTask, upsertBoardTask } from "@/features/boards/cache";

export function useTask(task: Id | null) {
  return useQuery({ queryKey: keys.task(task ?? 0), queryFn: () => api.tasks.get(task ?? 0), enabled: !!task && task > 0 });
}

export function useActivity(task: Id) {
  return useInfiniteQuery({
    queryKey: keys.activity(task),
    queryFn: ({ pageParam }) => api.tasks.activity(task, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.currentPage < last.lastPage ? last.currentPage + 1 : undefined),
    enabled: task > 0,
  });
}

// Every change to a task writes history, so the History tab refetches after each one.
function refreshHistory(queries: QueryClient, task: Id) {
  void queries.invalidateQueries({ queryKey: keys.activity(task) });
}

let tempIds = -1;

function draftTask(board: Board, input: TaskInput, me: User | undefined): Task {
  const columnTasks = (board.tasks ?? []).filter((t) => t.columnId === input.columnId);
  const last = columnTasks.reduce((max, t) => Math.max(max, t.position), 0);
  const now = new Date().toISOString();

  return {
    id: tempIds--,
    boardId: board.id,
    columnId: input.columnId ?? board.columns?.[0]?.id ?? 0,
    number: 0,
    key: `${board.key}-…`,
    title: input.title,
    priority: input.priority ?? "medium",
    points: input.points ?? null,
    position: last + 1024,
    dueOn: input.dueOn ?? null,
    sprintId: input.sprintId ?? null,
    goalId: input.goalId ?? null,
    completedAt: null,
    createdBy: me?.id ?? 0,
    createdAt: now,
    updatedAt: now,
    commentCount: 0,
    attachmentCount: 0,
    assignees: [],
    tags: [],
  };
}

export function useCreateTask(board: Board) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: async (input: TaskInput) => {
      const me = queries.getQueryData<User>(keys.me);
      const draft = draftTask(board, input, me);
      const withClient = { ...input, clientId: input.clientId ?? uuid() };

      upsertBoardTask(queries, draft);

      const saved = await outbox.perform<Task>({ kind: "createTask", boardId: board.id, tempId: draft.id, input: withClient });

      if (saved) replaceBoardTask(queries, board.id, draft.id, saved);
      return saved;
    },
    onError: (error) => {
      toastError(error);
      void queries.invalidateQueries({ queryKey: keys.board(board.id) });
    },
  });
}

export function useUpdateTask(task: Pick<Task, "id" | "boardId">) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: async (changes: TaskChanges) => {
      const current = findTask(queries, task.boardId, task.id);

      if (current) upsertBoardTask(queries, { ...current, ...changes } as Task);
      queries.setQueryData<TaskDetail>(keys.task(task.id), (d) => (d ? { ...d, ...changes } : d));

      const saved = await outbox.perform<Task>({ kind: "updateTask", taskId: task.id, changes });

      if (saved) upsertBoardTask(queries, saved);
      refreshHistory(queries, task.id);
      return saved;
    },
    onError: (error) => {
      toastError(error);
      void queries.invalidateQueries({ queryKey: keys.board(task.boardId) });
      void queries.invalidateQueries({ queryKey: keys.task(task.id) });
    },
  });
}

export function useMoveTask(boardId: Id) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: async ({ taskId, ...input }: MoveInput & { taskId: Id }) => {
      const current = findTask(queries, boardId, taskId);
      const before = current ? { ...current } : undefined;

      if (current) upsertBoardTask(queries, { ...current, columnId: input.columnId, position: input.position });

      try {
        const saved = await outbox.perform<Task>({ kind: "moveTask", taskId, input });
        if (saved) upsertBoardTask(queries, saved);
        refreshHistory(queries, taskId);
        return saved;
      } catch (error) {
        if (before) upsertBoardTask(queries, before);
        throw error;
      }
    },
  });
}

export function useAssignTask(task: Pick<Task, "id" | "boardId">) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: ({ userIds, primaryId }: { userIds: Id[]; primaryId: Id | null }) => api.tasks.assign(task.id, userIds, primaryId),
    onSuccess: (saved) => {
      upsertBoardTask(queries, saved);
      refreshHistory(queries, task.id);
    },
    onError: toastError,
  });
}

export function useTagTask(task: Pick<Task, "id" | "boardId">) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: (tagIds: Id[]) => api.tasks.tag(task.id, tagIds),
    onSuccess: (saved) => {
      upsertBoardTask(queries, saved);
      refreshHistory(queries, task.id);
    },
    onError: toastError,
  });
}

export function useDeleteTask(task: Pick<Task, "id" | "boardId">) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: () => api.tasks.remove(task.id),
    onSuccess: () => {
      removeBoardTask(queries, task.boardId, task.id);
      queries.removeQueries({ queryKey: keys.task(task.id) });
      toast.success("Task deleted");
    },
    onError: toastError,
  });
}

export function useAddComment(taskId: Id) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: async (body: string) => {
      const me = queries.getQueryData<User>(keys.me);
      const clientId = uuid();
      const draft: Comment = {
        id: -Date.now(),
        taskId,
        body,
        createdAt: new Date().toISOString(),
        author: { id: me?.id ?? 0, name: me?.name ?? "You", avatarColor: me?.avatarColor },
      };

      queries.setQueryData<TaskDetail>(keys.task(taskId), (d) => (d ? { ...d, comments: [...d.comments, draft], commentCount: d.commentCount + 1 } : d));

      const saved = await outbox.perform<Comment>({ kind: "comment", taskId, body, clientId });

      if (saved) {
        queries.setQueryData<TaskDetail>(keys.task(taskId), (d) => (d ? { ...d, comments: d.comments.map((c) => (c.id === draft.id ? saved : c)) } : d));
        refreshHistory(queries, taskId);
      }

      return saved;
    },
    onError: (error) => {
      toastError(error);
      void queries.invalidateQueries({ queryKey: keys.task(taskId) });
    },
  });
}

export function useTaskDetailMutation<TInput>(taskId: Id, fn: (input: TInput) => Promise<unknown>, success?: string) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.task(taskId) });
      void queries.invalidateQueries({ queryKey: ["board"] });
      if (success) toast.success(success);
    },
    onError: toastError,
  });
}
