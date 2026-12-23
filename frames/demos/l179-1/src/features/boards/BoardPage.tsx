import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { taskStatuses } from "../../../shared/schemas";
import type { Task, TaskStatus } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import MembersDialog from "./MembersDialog";
import TaskCard from "./TaskCard";
import TaskDialog from "./TaskDialog";
import { deleteBoard } from "./boardsApi";
import { getToday, sortTasks, statusNames } from "./tasks";
import { boardQuery, boardsQuery } from "./useBoards";
import { tasksQuery, useMoveTask } from "./useTasks";

type OpenDialog = { type: "create" | "members" | "delete" } | { type: "edit"; task: Task } | null;

function DeleteBoardDialog({
  id,
  name,
  onClose,
}: {
  id: string;
  name: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: () => deleteBoard(id),
    onSuccess: async () => {
      await navigate("/");
      queryClient.removeQueries({ queryKey: boardQuery(id).queryKey });
      await queryClient.invalidateQueries({ queryKey: boardsQuery.queryKey, exact: true });
    },
  });

  return (
    <Dialog title={`Delete "${name}"?`} onClose={onClose}>
      <p className="mb-4">All tasks of this board are deleted too. This can't be undone.</p>
      {remove.isError && (
        <p role="alert" className="mb-4 text-red-700">
          {getErrorText(remove.error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Keep</Button>
        <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

function BoardPage({ userId }: { userId: string }) {
  const { boardId = "" } = useParams();
  const [search, setSearch] = useSearchParams();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [moved, setMoved] = useState<{ task: Task; status: TaskStatus } | null>(null);
  const board = useQuery(boardQuery(boardId));
  const tasks = useQuery(tasksQuery(boardId));
  const move = useMoveTask(boardId);

  const error = board.error ?? tasks.error;
  if (error) {
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <div role="alert">
        <p className="mb-2">
          {isMissing ? "This board doesn't exist, or you are not a member." : getErrorText(error)}
        </p>
        <Link to="/" className="underline">
          All boards
        </Link>
      </div>
    );
  }
  if (!board.data || !tasks.data) return <p>Loading...</p>;

  const { name, ownerId, members } = board.data;
  const onlyMine = search.get("mine") === "1";
  const visible = sortTasks(tasks.data).filter((task) => !onlyMine || task.assigneeId === userId);
  const today = getToday();

  function handleMove(task: Task, status: TaskStatus) {
    setMoved({ task, status });
    move.mutate({ taskId: task.id, status });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold break-words">{name}</h1>
        <Button
          aria-pressed={onlyMine}
          className={onlyMine ? "ring-2 ring-brand" : ""}
          onClick={() => setSearch(onlyMine ? {} : { mine: "1" })}
        >
          {onlyMine && <span aria-hidden="true">✓&nbsp;</span>}
          Only my tasks
        </Button>
        <Button onClick={() => setDialog({ type: "members" })}>Team ({members.length})</Button>
        {ownerId === userId && (
          <Button onClick={() => setDialog({ type: "delete" })}>Delete board</Button>
        )}
        <Button variant="primary" onClick={() => setDialog({ type: "create" })}>
          New task
        </Button>
      </div>
      <p role="status" className="sr-only">
        {moved && `"${moved.task.title}" is now in ${statusNames[moved.status]}`}
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {taskStatuses.map((status) => {
          const column = visible.filter((task) => task.status === status);
          return (
            <section
              key={status}
              aria-label={statusNames[status]}
              className="rounded-xl bg-slate-200 p-3"
            >
              <h2 className="mb-3 font-bold">
                {statusNames[status]} ({column.length})
              </h2>
              <ul className="grid gap-3">
                {column.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    today={today}
                    assignee={members.find(({ id }) => id === task.assigneeId)}
                    shouldFocus={moved?.task.id === task.id}
                    onOpen={() => setDialog({ type: "edit", task })}
                    onMove={(newStatus) => handleMove(task, newStatus)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {dialog?.type === "create" && (
        <TaskDialog boardId={boardId} members={members} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === "edit" && (
        <TaskDialog
          boardId={boardId}
          members={members}
          task={dialog.task}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "members" && (
        <MembersDialog
          board={board.data}
          isOwner={ownerId === userId}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteBoardDialog id={boardId} name={name} onClose={() => setDialog(null)} />
      )}
    </>
  );
}

export default BoardPage;
