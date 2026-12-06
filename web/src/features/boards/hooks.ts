import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, type BoardInput, type ColumnInput } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Board, Id } from "@/lib/types";

export function useBoards(team: Id) {
  return useQuery({ queryKey: keys.boards(team), queryFn: () => api.boards.list(team), enabled: team > 0 });
}

export function useBoard(board: Id) {
  return useQuery({ queryKey: keys.board(board), queryFn: () => api.boards.get(board), enabled: board > 0 });
}

export function useCreateBoard(team: Id) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: (input: BoardInput) => api.boards.create(team, input),
    onSuccess: (board) => {
      queries.setQueryData<Board[]>(keys.boards(team), (old = []) => [...old, board]);
      toast.success(`Created ${board.name}`);
    },
    onError: toastError,
  });
}

export function useUpdateBoard(board: Board) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: (input: Partial<BoardInput>) => api.boards.update(board.id, input),
    onSuccess: (updated) => {
      queries.setQueryData<Board>(keys.board(board.id), (old) => (old ? { ...old, ...updated, columns: old.columns, tasks: old.tasks } : updated));
      void queries.invalidateQueries({ queryKey: keys.boards(board.teamId) });
      toast.success("Board saved");
    },
    onError: toastError,
  });
}

export function useArchiveBoard(board: Board) {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: () => api.boards.archive(board.id),
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.boards(board.teamId) });
      toast.success(`Archived ${board.name}`);
    },
    onError: toastError,
  });
}

function useBoardRefresh(board: Id) {
  const queries = useQueryClient();
  return () => queries.invalidateQueries({ queryKey: keys.board(board) });
}

export function useColumnMutations(board: Id) {
  const refresh = useBoardRefresh(board);
  const options = { onSuccess: refresh, onError: toastError };

  return {
    add: useMutation({ mutationFn: (input: ColumnInput & { name: string }) => api.boards.addColumn(board, input), ...options }),
    update: useMutation({ mutationFn: ({ id, ...input }: ColumnInput & { id: Id }) => api.boards.updateColumn(id, input), ...options }),
    remove: useMutation({ mutationFn: (id: Id) => api.boards.removeColumn(id), ...options }),
    order: useMutation({ mutationFn: (ids: Id[]) => api.boards.orderColumns(board, ids), ...options }),
  };
}
