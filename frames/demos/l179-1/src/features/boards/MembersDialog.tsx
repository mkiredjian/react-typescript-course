import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { memberInputSchema } from "../../../shared/schemas";
import type { Board } from "../../../shared/schemas";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { addMember } from "./boardsApi";
import { boardQuery } from "./useBoards";

type Props = { board: Board; isOwner: boolean; onClose: () => void };

function MembersDialog({ board, isOwner, onClose }: Props) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(memberInputSchema),
    defaultValues: { email: "" },
  });
  const invite = useMutation({
    mutationFn: (input: { email: string }) => addMember(board.id, input),
    onSuccess: (changed) => {
      queryClient.setQueryData(boardQuery(board.id).queryKey, changed);
      reset();
    },
  });
  const serverError =
    invite.error instanceof ApiError && invite.error.fieldErrors.email
      ? invite.error.fieldErrors.email
      : invite.error && getErrorText(invite.error);

  return (
    <Dialog title="Team" onClose={onClose}>
      <ul className="mb-4 grid gap-2">
        {board.members.map(({ id, name, email }) => (
          <li key={id}>
            <strong>{name}</strong> {id === board.ownerId && "(owner)"}
            <br />
            <span className="text-sm text-ink-soft">{email}</span>
          </li>
        ))}
      </ul>
      {isOwner && (
        <form
          noValidate
          className="mb-4 grid gap-2"
          onSubmit={(event) => handleSubmit((input) => invite.mutate(input))(event)}
        >
          <Field
            label="Invite by email"
            error={formState.errors.email?.message ?? serverError ?? undefined}
          >
            {(control) => (
              <input {...control} {...register("email")} type="email" autoComplete="off" />
            )}
          </Field>
          <Button type="submit" disabled={invite.isPending}>
            Invite
          </Button>
        </form>
      )}
      <Button variant="primary" onClick={onClose}>
        Close
      </Button>
    </Dialog>
  );
}

export default MembersDialog;
