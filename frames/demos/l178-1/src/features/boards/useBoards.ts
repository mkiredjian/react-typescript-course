import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { createBoard, fetchBoard, fetchBoards } from "./boardsApi";

export const boardsQuery = queryOptions({ queryKey: ["boards"], queryFn: fetchBoards });

export const boardQuery = (boardId: string) =>
  queryOptions({ queryKey: ["boards", boardId], queryFn: () => fetchBoard(boardId) });

export function useCreateBoard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBoard,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true }),
  });
}
