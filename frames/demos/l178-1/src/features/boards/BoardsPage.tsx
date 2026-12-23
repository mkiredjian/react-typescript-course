import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { boardInputSchema } from "../../../shared/schemas";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import { boardsQuery, useCreateBoard } from "./useBoards";

function NewBoardForm() {
  const navigate = useNavigate();
  const create = useCreateBoard();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(boardInputSchema),
    defaultValues: { name: "" },
  });

  function send(input: { name: string }) {
    create.mutate(input, { onSuccess: ({ id }) => navigate(`/boards/${id}`) });
  }

  return (
    <form
      noValidate
      onSubmit={(event) => handleSubmit(send)(event)}
      className="mb-6 flex max-w-md items-start gap-2"
    >
      <div className="flex-1">
        <Field
          label="New board"
          error={
            formState.errors.name?.message ??
            (create.error ? getErrorText(create.error) : undefined)
          }
        >
          {(control) => <input {...control} {...register("name")} autoComplete="off" />}
        </Field>
      </div>
      <Button type="submit" variant="primary" className="mt-7" disabled={create.isPending}>
        Create
      </Button>
    </form>
  );
}

function BoardsPage({ userId }: { userId: string }) {
  const { data: boards, isError, refetch } = useQuery(boardsQuery);

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">My boards</h1>
      <NewBoardForm />
      {isError && (
        <div role="alert">
          <p className="mb-2">The boards could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {!boards && !isError && <p>Loading...</p>}
      {boards?.length === 0 && <p>You have no boards yet. Create your first one.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {boards?.map(({ id, name, ownerId, openTasks }) => (
          <li key={id} className="rounded-xl border border-line bg-white p-4">
            <Link to={`/boards/${id}`} className="text-lg font-bold break-words underline">
              {name}
            </Link>
            <p className="text-ink-soft">
              {openTasks === 1 ? "1 open task" : `${openTasks} open tasks`}
              {ownerId !== userId && ", shared with you"}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default BoardsPage;
