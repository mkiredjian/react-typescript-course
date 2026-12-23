import type { SubmitEvent } from "react";
import BoardColumn from "./BoardColumn";
import { columns } from "./board";
import { useBoardStore } from "./boardStore";

function NewTaskForm() {
  const addTask = useBoardStore((state) => state.addTask);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title")).trim();
    if (title === "") return;
    addTask(title);
    form.reset();
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" aria-label="New task" placeholder="New task" />
      <button>Add</button>
    </form>
  );
}

function FilterField() {
  const filter = useBoardStore((state) => state.filter);
  const setFilter = useBoardStore((state) => state.setFilter);
  return (
    <label>
      Filter{" "}
      <input
        type="search"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
    </label>
  );
}

function UndoMessage() {
  const title = useBoardStore((state) => state.lastDeleted?.task.title);
  const undoDelete = useBoardStore((state) => state.undoDelete);
  return (
    <p role="status">
      {title !== undefined && (
        <>
          "{title}" was deleted. <button onClick={undoDelete}>Undo</button>
        </>
      )}
    </p>
  );
}

function BoardDemo() {
  return (
    <>
      <NewTaskForm />
      <FilterField />
      <div className="board">
        {columns.map((id) => (
          <BoardColumn key={id} id={id} />
        ))}
      </div>
      <UndoMessage />
    </>
  );
}

export default BoardDemo;
