export const columns = ["todo", "doing", "done"] as const;
export type ColumnId = (typeof columns)[number];

export const columnTitles: Record<ColumnId, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Done",
};

export type Task = { id: string; title: string; column: ColumnId };

export function moveTask(tasks: Task[], id: string, step: -1 | 1): Task[] {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const column = columns[columns.indexOf(task.column) + step];
    return column ? { ...task, column } : task;
  });
}

export function restoreTask(tasks: Task[], task: Task, index: number): Task[] {
  return tasks.toSpliced(index, 0, task);
}

export function readTasks(saved: unknown): Task[] | null {
  if (typeof saved !== "object" || saved === null || !("tasks" in saved)) return null;
  const { tasks } = saved;
  return Array.isArray(tasks) && tasks.every(isTask) ? tasks : null;
}

function isTask(value: unknown): value is Task {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "column" in value &&
    columns.some((column) => column === value.column)
  );
}
