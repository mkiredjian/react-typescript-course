import { useSearchParams } from "react-router";
import Button from "../../ui/Button";
import Field from "../../ui/Field";
import Pagination from "../../ui/Pagination";
import SearchField from "../../ui/SearchField";
import CustomerTable from "./CustomerTable";
import { changeParams, readParams, writeParams } from "./listParams";
import type { ListParams } from "./listParams";
import { useCustomers } from "./useCustomers";

function CustomersPage() {
  const [search, setSearch] = useSearchParams();
  const params = readParams(search);
  const { data, isError, isPlaceholderData, refetch } = useCustomers(params);

  function change(values: Partial<ListParams>, options?: { replace: boolean }) {
    setSearch(writeParams(changeParams(params, values)), options);
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Customers</h1>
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
    </>
  );
}

export default CustomersPage;
