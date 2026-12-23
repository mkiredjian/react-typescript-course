import { useShallow } from "zustand/react/shallow";
import TaskCard from "./TaskCard";
import { columnTitles } from "./board";
import type { ColumnId } from "./board";
import { useBoardStore } from "./boardStore";

function BoardColumn({ id }: { id: ColumnId }) {
  const tasks = useBoardStore(
    useShallow((state) => {
      const text = state.filter.trim().toLowerCase();
      return state.tasks.filter(
        (task) => task.column === id && task.title.toLowerCase().includes(text),
      );
    }),
  );

  return (
    <section className="column" aria-label={columnTitles[id]}>
      <h4>
        {columnTitles[id]} ({tasks.length})
      </h4>
      <ul>
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
      </ul>
    </section>
  );
}

export default BoardColumn;
