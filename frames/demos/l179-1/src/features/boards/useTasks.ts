import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TaskStatus } from "../../../shared/schemas";
import { getErrorText } from "../../lib/http";
import { showToast } from "../../ui/toasts";
import { fetchTasks, moveTask } from "./tasksApi";
import { boardsQuery } from "./useBoards";

export const tasksQuery = (boardId: string) =>
  queryOptions({
    queryKey: ["boards", boardId, "tasks"],
    queryFn: () => fetchTasks(boardId),
    refetchInterval: 30_000,
  });

/** After a change: load the tasks, and the numbers in the list of boards. */
export function useRefreshTasks(boardId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true });
    return queryClient.invalidateQueries({ queryKey: tasksQuery(boardId).queryKey });
  };
}

export function useMoveTask(boardId: string) {
  const queryClient = useQueryClient();
  const refresh = useRefreshTasks(boardId);
  const { queryKey } = tasksQuery(boardId);
  const mutationKey = ["move", boardId];

  function setStatus(taskId: string, status: TaskStatus) {
    queryClient.setQueryData(queryKey, (tasks) =>
      tasks?.map((task) => (task.id === taskId ? { ...task, status } : task)),
    );
  }

  return useMutation({
    mutationKey,
    scope: { id: `move-${boardId}` },
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      moveTask(boardId, taskId, status),
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData(queryKey)?.find(({ id }) => id === taskId)?.status;
      setStatus(taskId, status);
      return { before };
    },
    onError: (error, { taskId }, context) => {
      if (context?.before) setStatus(taskId, context.before);
      showToast(getErrorText(error));
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) === 1) return refresh();
    },
  });
}
