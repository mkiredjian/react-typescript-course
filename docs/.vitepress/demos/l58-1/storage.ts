import type { Task } from "./tasks";

const STORAGE_KEY = "todo-tasks";

function isTask(value: unknown): value is Task {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "isDone" in value &&
    typeof value.isDone === "boolean"
  );
}

export function loadTasks(): Task[] {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return [];

    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? data.filter(isTask) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    console.error("The tasks could not be saved.");
  }
}
