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

// Seeded from the clock because queued creates outlive the page, and their temp ids must not repeat after a reload.
let nextTempId = -Date.now();

function draftTask(board: Board, input: TaskInput, me: User | undefined): Task {
  const columnTasks = (board.tasks ?? []).filter((t) => t.columnId === input.columnId);
  const last = columnTasks.reduce((max, t) => Math.max(max, t.position), 0);
  const now = new Date().toISOString();

  return {
    id: nextTempId--,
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

// onMutate makes the draft, and mutationFn needs its temp id for the outbox; both receive the same input object.
const drafts = new WeakMap<TaskInput, Task>();

// A queued change resolves with nothing: it stays applied and the outbox syncs it later, so only a rejection rolls back.
export function useCreateTask(board: Board) {
  const queries = useQueryClient();

  return useMutation({
    onMutate: async (input: TaskInput) => {
      await queries.cancelQueries({ queryKey: keys.board(board.id) });

      const draft = draftTask(board, input, queries.getQueryData<User>(keys.me));

      drafts.set(input, draft);
      upsertBoardTask(queries, draft);
      return { draft };
    },
    mutationFn: (input: TaskInput) => {
      const draft = drafts.get(input)!;
      const withClient = { ...input, clientId: input.clientId ?? uuid() };

      return outbox.perform<Task>({ kind: "createTask", boardId: board.id, tempId: draft.id, input: withClient });
    },
    onSuccess: (saved, _input, context) => {
      if (saved) replaceBoardTask(queries, board.id, context.draft.id, saved);
    },
    onError: (error, _input, context) => {
      if (context) removeBoardTask(queries, board.id, context.draft.id);
      toastError(error);
    },
    onSettled: (_saved, error) => {
      if (error) void queries.invalidateQueries({ queryKey: keys.board(board.id) });
    },
  });
}

export function useUpdateTask(task: Pick<Task, "id" | "boardId">) {
  const queries = useQueryClient();

  return useMutation({
    onMutate: async (changes: TaskChanges) => {
      await Promise.all([queries.cancelQueries({ queryKey: keys.board(task.boardId) }), queries.cancelQueries({ queryKey: keys.task(task.id) })]);

      const current = findTask(queries, task.boardId, task.id);
      const detail = queries.getQueryData<TaskDetail>(keys.task(task.id));

      if (current) upsertBoardTask(queries, { ...current, ...changes } as Task);
      queries.setQueryData<TaskDetail>(keys.task(task.id), (d) => (d ? { ...d, ...changes } : d));
      return { current, detail };
    },
    mutationFn: (changes: TaskChanges) => outbox.perform<Task>({ kind: "updateTask", taskId: task.id, changes }),
    onSuccess: (saved) => {
      if (saved) upsertBoardTask(queries, saved);
    },
    onError: (error, _changes, context) => {
      if (context?.current) upsertBoardTask(queries, context.current);
      if (context?.detail) queries.setQueryData(keys.task(task.id), context.detail);
      toastError(error);
    },
    onSettled: (saved, error) => {
      if (error) {
        void queries.invalidateQueries({ queryKey: keys.board(task.boardId) });
        void queries.invalidateQueries({ queryKey: keys.task(task.id) });
      } else if (saved) {
        refreshHistory(queries, task.id);
      }
    },
  });
}

export function useMoveTask(boardId: Id) {
  const queries = useQueryClient();

  return useMutation({
    onMutate: async ({ taskId, columnId, position }: MoveInput & { taskId: Id }) => {
      await queries.cancelQueries({ queryKey: keys.board(boardId) });

      const current = findTask(queries, boardId, taskId);

      if (current) upsertBoardTask(queries, { ...current, columnId, position });
      return { current };
    },
    mutationFn: ({ taskId, ...input }: MoveInput & { taskId: Id }) => outbox.perform<Task>({ kind: "moveTask", taskId, input }),
    onSuccess: (saved) => {
      if (saved) upsertBoardTask(queries, saved);
    },
    onError: (error, _input, context) => {
      if (context?.current) upsertBoardTask(queries, context.current);
      toastError(error);
    },
    onSettled: (saved, error, { taskId }) => {
      if (error) void queries.invalidateQueries({ queryKey: keys.board(boardId) });
      else if (saved) refreshHistory(queries, taskId);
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
    onMutate: async (body: string) => {
      await queries.cancelQueries({ queryKey: keys.task(taskId) });

      const me = queries.getQueryData<User>(keys.me);
      const draft: Comment = {
        id: -Date.now(),
        taskId,
        body,
        createdAt: new Date().toISOString(),
        author: { id: me?.id ?? 0, name: me?.name ?? "You", avatarColor: me?.avatarColor },
      };

      queries.setQueryData<TaskDetail>(keys.task(taskId), (d) => (d ? { ...d, comments: [...d.comments, draft], commentCount: d.commentCount + 1 } : d));
      return { draft };
    },
    mutationFn: (body: string) => outbox.perform<Comment>({ kind: "comment", taskId, body, clientId: uuid() }),
    onSuccess: (saved, _body, context) => {
      if (!saved) return;

      queries.setQueryData<TaskDetail>(keys.task(taskId), (d) => (d ? { ...d, comments: d.comments.map((c) => (c.id === context.draft.id ? saved : c)) } : d));
      refreshHistory(queries, taskId);
    },
    onError: (error, _body, context) => {
      if (context) {
        queries.setQueryData<TaskDetail>(keys.task(taskId), (d) =>
          d ? { ...d, comments: d.comments.filter((c) => c.id !== context.draft.id), commentCount: Math.max(0, d.commentCount - 1) } : d,
        );
      }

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
