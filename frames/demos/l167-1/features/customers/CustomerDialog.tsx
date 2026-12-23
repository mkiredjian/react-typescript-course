import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiError, getErrorText } from "../../lib/http";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import Field from "../../ui/Field";
import { showToast } from "../../ui/toasts";
import { customerInputSchema, plans, statuses } from "./customer";
import type { Customer, CustomerInput } from "./customer";
import { createCustomer, fetchCustomer, updateCustomer } from "./customersApi";

const emptyCustomer: CustomerInput = { name: "", email: "", plan: "basic", status: "active" };

type Props = { customer?: Customer; onClose: () => void };

function CustomerDialog({ customer, onClose }: Props) {
  const queryClient = useQueryClient();
  const [version, setVersion] = useState(customer?.version ?? 0);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerInputSchema),
    mode: "onTouched",
    defaultValues: customer ?? emptyCustomer,
  });

  const save = useMutation({
    mutationFn: (input: CustomerInput) =>
      customer ? updateCustomer(customer.id, version, input) : createCustomer(input),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      showToast(`${saved.name} was saved`);
      onClose();
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      for (const field of ["name", "email", "plan", "status"] as const) {
        const message = error.fieldErrors[field];
        if (message) setError(field, { message }, { shouldFocus: true });
      }
    },
  });

  const loadNewest = useMutation({
    mutationFn: fetchCustomer,
    onSuccess: (newest) => {
      setVersion(newest.version);
      reset(newest);
      save.reset();
    },
  });

  const isConflict = save.error instanceof ApiError && save.error.status === 409;

  return (
    <Dialog title={customer ? `Edit ${customer.name}` : "New customer"} onClose={onClose}>
      <form
        onSubmit={(event) => handleSubmit((input) => save.mutate(input))(event)}
        noValidate
        className="grid gap-4"
      >
        <Field label="Name" error={errors.name?.message}>
          {(control) => <input {...control} {...register("name")} autoComplete="off" />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <input {...control} {...register("email")} type="email" autoComplete="off" />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Plan" error={errors.plan?.message}>
            {(control) => (
              <select {...control} {...register("plan")}>
                {plans.map((plan) => (
                  <option key={plan}>{plan}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="State" error={errors.status?.message}>
            {(control) => (
              <select {...control} {...register("status")}>
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            )}
          </Field>
        </div>

        {save.isError && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-red-900">
            <p>{getErrorText(save.error)}</p>
            {isConflict && customer && (
              <Button
                className="mt-2"
                disabled={loadNewest.isPending}
                onClick={() => loadNewest.mutate(customer.id)}
              >
                Load the newest version
              </Button>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default CustomerDialog;
