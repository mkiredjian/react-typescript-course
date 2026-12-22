export type Task = {
  id: string;
  title: string;
  isDone: boolean;
};

export const FILTERS = ["all", "active", "done"] as const;
export type Filter = (typeof FILTERS)[number];

export function addTask(tasks: Task[], title: string): Task[] {
  return [...tasks, { id: crypto.randomUUID(), title, isDone: false }];
}

export function updateTask(
  tasks: Task[],
  id: string,
  changes: Partial<Omit<Task, "id">>,
): Task[] {
  return tasks.map((task) => (task.id === id ? { ...task, ...changes } : task));
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((task) => task.id !== id);
}

export function filterTasks(tasks: Task[], filter: Filter): Task[] {
  if (filter === "active") return tasks.filter((task) => !task.isDone);
  if (filter === "done") return tasks.filter((task) => task.isDone);
  return tasks;
}
