import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { taskInputSchema } from "../../../shared/schemas";
import type { Task, TaskInput, User } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { createTask, deleteTask, updateTask } from "./tasksApi";
import { tasksQuery, useRefreshTasks } from "./useTasks";

type Props = { boardId: string; members: User[]; task?: Task; onClose: () => void };

const toForm = (task?: Task) => ({
  title: task?.title ?? "",
  description: task?.description ?? "",
  assigneeId: task?.assigneeId ?? "",
  dueDate: task?.dueDate ?? "",
});

function TaskDialog({ boardId, members, task, onClose }: Props) {
  const queryClient = useQueryClient();
  const refresh = useRefreshTasks(boardId);
  const [version, setVersion] = useState(task?.version ?? 0);
  const { register, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(taskInputSchema),
    defaultValues: toForm(task),
  });
  const { errors } = formState;

  async function finish() {
    await refresh();
    onClose();
  }

  const save = useMutation({
    mutationFn: (input: TaskInput) =>
      task ? updateTask(boardId, task.id, version, input) : createTask(boardId, input),
    onSuccess: finish,
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      for (const field of ["title", "description", "assigneeId", "dueDate"] as const) {
        const message = error.fieldErrors[field];
        if (message) setError(field, { message });
      }
    },
  });

  const remove = useMutation({
    mutationFn: (taskId: string) => deleteTask(boardId, taskId),
    onSuccess: finish,
  });

  const loadNewest = useMutation({
    mutationFn: () => queryClient.fetchQuery({ ...tasksQuery(boardId), staleTime: 0 }),
    onSuccess: (tasks) => {
      const newest = tasks.find(({ id }) => id === task?.id);
      if (!newest) return onClose(); // somebody has deleted it
      setVersion(newest.version);
      reset(toForm(newest));
      save.reset();
    },
  });

  const error = save.error ?? remove.error;
  const isConflict = error instanceof ApiError && error.status === 409;

  return (
    <Dialog title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => handleSubmit((input) => save.mutate(input))(event)}
      >
        <Field label="Title" error={errors.title?.message}>
          {(control) => <input {...control} {...register("title")} autoComplete="off" />}
        </Field>
        <Field label="Description" error={errors.description?.message}>
          {(control) => (
            <textarea
              {...control}
              {...register("description")}
              className={`${control.className} h-24 py-2`}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Person" error={errors.assigneeId?.message}>
            {(control) => (
              <select {...control} {...register("assigneeId")}>
                <option value="">Nobody</option>
                {members.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Until" error={errors.dueDate?.message}>
            {(control) => <input {...control} {...register("dueDate")} type="date" />}
          </Field>
        </div>
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
            <p>{getErrorText(error)}</p>
            {isConflict && (
              <Button
                className="mt-2"
                disabled={loadNewest.isPending}
                onClick={() => loadNewest.mutate()}
              >
                Load the newest version
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {task && (
            <Button
              variant="danger"
              className="mr-auto"
              disabled={remove.isPending}
              onClick={() => remove.mutate(task.id)}
            >
              Delete
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default TaskDialog;
