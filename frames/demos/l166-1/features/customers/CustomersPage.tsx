import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import Pagination from "../../ui/Pagination";
import SearchField from "../../ui/SearchField";
import CustomerDialog from "./CustomerDialog";
import CustomerTable from "./CustomerTable";
import DeleteDialog from "./DeleteDialog";
import type { Customer } from "./customer";
import { changeParams, readParams, writeParams } from "./listParams";
import type { ListParams } from "./listParams";
import { useCustomers } from "./useCustomers";

type OpenDialog =
  | { type: "create" }
  | { type: "edit"; customer: Customer }
  | { type: "delete"; customer: Customer }
  | null;

type Props = { canWrite: boolean; canDelete: boolean };

function CustomersPage({ canWrite, canDelete }: Props) {
  const [search, setSearch] = useSearchParams();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const params = readParams(search);
  const { data, isError, isPlaceholderData, refetch } = useCustomers(params);

  function change(values: Partial<ListParams>, options?: { replace: boolean }) {
    setSearch(writeParams(changeParams(params, values)), options);
  }

  function handleDeleted() {
    flushSync(() => setDialog(null)); // first close, because everything behind it is blocked
    headingRef.current?.focus(); // the button "Delete" doesn't exist anymore
  }

  function renderActions(customer: Customer) {
    return (
      <div className="flex gap-2">
        <Button
          aria-label={`Edit ${customer.name}`}
          onClick={() => setDialog({ type: "edit", customer })}
        >
          Edit
        </Button>
        {canDelete && (
          <Button
            aria-label={`Delete ${customer.name}`}
            onClick={() => setDialog({ type: "delete", customer })}
          >
            Delete
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
          Customers
        </h1>
        {canWrite && (
          <Button variant="primary" onClick={() => setDialog({ type: "create" })}>
            New customer
          </Button>
        )}
      </div>
      <div className="mb-4 grid gap-4 sm:grid-cols-[1fr_12rem]">
        <SearchField
          label="Search"
          value={params.q}
          onSearch={(q) => change({ q }, { replace: true })}
        />
        <Field label="Status">
          {(control) => (
            <select
              {...control}
              value={params.status}
              onChange={(event) => change({ status: event.target.value as ListParams["status"] })}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          )}
        </Field>
      </div>

      {isError && (
        <div role="alert" className="mb-4">
          <p className="mb-2">The customers could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {!data && !isError && <p>Loading...</p>}
      {data && (
        <div className={isPlaceholderData ? "opacity-60" : ""} aria-busy={isPlaceholderData}>
          <p role="status" className="mb-2 text-ink-soft">
            {data.total === 1 ? "1 customer" : `${data.total} customers`}
          </p>
          {data.total > 0 && (
            <CustomerTable
              customers={data.items}
              sort={params.sort}
              onSort={(sort) => change({ sort })}
              renderActions={canWrite ? renderActions : undefined}
            />
          )}
          <div className="mt-4">
            <Pagination
              page={data.page}
              pageCount={data.pageCount}
              onChange={(page) => change({ page })}
            />
          </div>
        </div>
      )}

      {dialog?.type === "create" && <CustomerDialog onClose={() => setDialog(null)} />}
      {dialog?.type === "edit" && (
        <CustomerDialog customer={dialog.customer} onClose={() => setDialog(null)} />
      )}
      {dialog?.type === "delete" && (
        <DeleteDialog
          customer={dialog.customer}
          onClose={() => setDialog(null)}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}

export default CustomersPage;
