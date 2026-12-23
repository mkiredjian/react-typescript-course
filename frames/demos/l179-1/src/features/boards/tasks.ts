import type { Task, TaskStatus } from "../../../shared/schemas";
import { taskStatuses } from "../../../shared/schemas";

export const statusNames: Record<TaskStatus, string> = {
  todo: "To do",
  doing: "Doing",
  done: "Done",
};

export function getNeighbor(status: TaskStatus, step: -1 | 1): TaskStatus | undefined {
  return taskStatuses[taskStatuses.indexOf(status) + step];
}

export function isOverdue(task: Task, today: string): boolean {
  return task.status !== "done" && task.dueDate !== null && task.dueDate < today;
}

/** Tasks with a date first, the most urgent at the top. */
export function sortTasks(tasks: Task[]): Task[] {
  return tasks.toSorted((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
}

export const getToday = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
