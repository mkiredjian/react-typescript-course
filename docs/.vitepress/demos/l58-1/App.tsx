import { useState } from "react";
import FilterBar from "./FilterBar";
import TaskForm from "./TaskForm";
import TaskItem from "./TaskItem";
import { loadTasks, saveTasks } from "./storage";
import { addTask, filterTasks, removeTask, updateTask } from "./tasks";
import type { Filter, Task } from "./tasks";

function App() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [filter, setFilter] = useState<Filter>("all");

  const visibleTasks = filterTasks(tasks, filter);
  const openCount = filterTasks(tasks, "active").length;

  function changeTasks(nextTasks: Task[]) {
    setTasks(nextTasks);
    saveTasks(nextTasks);
  }

  return (
    <main className="todo">
      <h1>My tasks</h1>

      <TaskForm onAdd={(title) => changeTasks(addTask(tasks, title))} />
      <FilterBar value={filter} onChange={setFilter} />

      {visibleTasks.length === 0 ? (
        <p>{tasks.length === 0 ? "No tasks yet. Add your first one!" : "Nothing here."}</p>
      ) : (
        <ul className="task-list">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={() =>
                changeTasks(updateTask(tasks, task.id, { isDone: !task.isDone }))
              }
              onRename={(title) => changeTasks(updateTask(tasks, task.id, { title }))}
              onDelete={() => changeTasks(removeTask(tasks, task.id))}
            />
          ))}
        </ul>
      )}

      <p>
        {openCount} {openCount === 1 ? "task" : "tasks"} left
      </p>
    </main>
  );
}

export default App;
