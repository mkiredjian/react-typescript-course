import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import { showToast } from "../../ui/toasts";
import type { Customer } from "./customer";
import { deleteCustomer } from "./customersApi";

type Props = { customer: Customer; onClose: () => void; onDeleted: () => void };

function DeleteDialog({ customer, onClose, onDeleted }: Props) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteCustomer(customer.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      showToast(`${customer.name} was deleted`);
      onDeleted();
    },
  });

  return (
    <Dialog title={`Delete ${customer.name}?`} onClose={onClose}>
      <p className="mb-4">This can't be undone.</p>
      {remove.isError && (
        <p role="alert" className="mb-4 text-red-700">
          {getErrorText(remove.error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Keep</Button>
        <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

export default DeleteDialog;
