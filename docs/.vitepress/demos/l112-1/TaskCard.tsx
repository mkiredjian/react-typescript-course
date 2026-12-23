import { columns } from "./board";
import type { Task } from "./board";
import { useBoardStore } from "./boardStore";

function TaskCard({ task }: { task: Task }) {
  const move = useBoardStore((state) => state.move);
  const deleteTask = useBoardStore((state) => state.deleteTask);
  const position = columns.indexOf(task.column);

  return (
    <li className="card">
      <div>{task.title}</div>
      <button
        aria-label={`Move ${task.title} left`}
        disabled={position === 0}
        onClick={() => move(task.id, -1)}
      >
        ←
      </button>
      <button
        aria-label={`Move ${task.title} right`}
        disabled={position === columns.length - 1}
        onClick={() => move(task.id, 1)}
      >
        →
      </button>
      <button aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}>
        ✕
      </button>
    </li>
  );
}

export default TaskCard;
