import { create } from "zustand";
import { persist } from "zustand/middleware";
import { moveTask, readTasks, restoreTask } from "./board";
import type { Task } from "./board";

type BoardStore = {
  tasks: Task[];
  filter: string;
  lastDeleted: { task: Task; index: number } | null;
  addTask: (title: string) => void;
  move: (id: string, step: -1 | 1) => void;
  deleteTask: (id: string) => void;
  undoDelete: () => void;
  setFilter: (filter: string) => void;
};

const startTasks: Task[] = [
  { id: "1", title: "Learn Zustand", column: "doing" },
  { id: "2", title: "Build a task board", column: "todo" },
  { id: "3", title: "Learn context", column: "done" },
];

export const useBoardStore = create<BoardStore>()(
  persist(
    (set) => ({
      tasks: startTasks,
      filter: "",
      lastDeleted: null,

      addTask: (title) =>
        set((state) => ({
          tasks: [...state.tasks, { id: crypto.randomUUID(), title, column: "todo" }],
        })),

      move: (id, step) => set((state) => ({ tasks: moveTask(state.tasks, id, step) })),

      deleteTask: (id) =>
        set((state) => {
          const index = state.tasks.findIndex((task) => task.id === id);
          if (index === -1) return state;
          return {
            tasks: state.tasks.toSpliced(index, 1),
            lastDeleted: { task: state.tasks[index], index },
          };
        }),

      undoDelete: () =>
        set((state) => {
          if (!state.lastDeleted) return state;
          const { task, index } = state.lastDeleted;
          return { tasks: restoreTask(state.tasks, task, index), lastDeleted: null };
        }),

      setFilter: (filter) => set({ filter }),
    }),
    {
      name: "course:board",
      partialize: ({ tasks }) => ({ tasks }),
      merge: (saved, current) => ({ ...current, tasks: readTasks(saved) ?? current.tasks }),
    },
  ),
);
