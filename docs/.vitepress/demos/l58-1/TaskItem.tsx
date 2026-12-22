import { useState } from "react";
import type { SubmitEvent } from "react";
import type { Task } from "./tasks";

type TaskItemProps = {
  task: Task;
  onToggle: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
};

function TaskItem({ task, onToggle, onRename, onDelete }: TaskItemProps) {
  const [draft, setDraft] = useState<string | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = draft?.trim() ?? "";
    if (title !== "") onRename(title);
    setDraft(null);
  }

  if (draft !== null) {
    return (
      <li className="task">
        <form onSubmit={handleSubmit} className="task-form">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDraft(null);
            }}
            aria-label={`Edit ${task.title}`}
            autoFocus
          />
          <button type="submit">Save</button>
          <button type="button" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="task">
      <label className={task.isDone ? "task-title done" : "task-title"}>
        <input type="checkbox" checked={task.isDone} onChange={onToggle} />
        {task.title}
      </label>
      <button onClick={() => setDraft(task.title)} aria-label={`Edit ${task.title}`}>
        Edit
      </button>
      <button onClick={onDelete} aria-label={`Delete ${task.title}`}>
        Delete
      </button>
    </li>
  );
}

export default TaskItem;
