import { useEffect, useRef } from "react";
import type { Task, TaskStatus, User } from "../../../shared/schemas";
import { formatDate } from "../../lib/dates";
import { getNeighbor, isOverdue, statusNames } from "./tasks";

type Props = {
  task: Task;
  assignee: User | undefined;
  today: string;
  shouldFocus: boolean;
  onOpen: () => void;
  onMove: (status: TaskStatus) => void;
};

const moveStyles =
  "size-10 cursor-pointer rounded-lg border border-line hover:bg-slate-100 disabled:invisible";

function TaskCard({ task, assignee, today, shouldFocus, onOpen, onMove }: Props) {
  const titleRef = useRef<HTMLButtonElement>(null);
  const previous = getNeighbor(task.status, -1);
  const next = getNeighbor(task.status, 1);

  // After moving, the card is a new element in another column
  useEffect(() => {
    if (shouldFocus) titleRef.current?.focus();
  }, [shouldFocus]);

  return (
    <li className="rounded-lg border border-line bg-white p-3 shadow-sm">
      <button
        ref={titleRef}
        type="button"
        onClick={onOpen}
        className="w-full cursor-pointer text-left font-medium break-words hover:underline"
      >
        {task.title}
      </button>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!previous}
          aria-label={previous && `Move "${task.title}" to ${statusNames[previous]}`}
          onClick={() => previous && onMove(previous)}
          className={moveStyles}
        >
          ←
        </button>
        <p className="text-center text-sm text-ink-soft">
          {assignee?.name ?? "Nobody"}
          {task.dueDate && (
            <span className={isOverdue(task, today) ? "block font-semibold text-red-700" : "block"}>
              {isOverdue(task, today) && "Late: "}
              {formatDate(task.dueDate)}
            </span>
          )}
        </p>
        <button
          type="button"
          disabled={!next}
          aria-label={next && `Move "${task.title}" to ${statusNames[next]}`}
          onClick={() => next && onMove(next)}
          className={moveStyles}
        >
          →
        </button>
      </div>
    </li>
  );
}

export default TaskCard;
