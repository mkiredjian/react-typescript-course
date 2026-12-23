import type { ReactNode } from "react";
import { formatDate } from "../../lib/dates";
import type { Customer } from "./customer";
import { toggleSort } from "./listParams";
import type { ListParams, SortKey } from "./listParams";

type Props = {
  customers: Customer[];
  sort: ListParams["sort"];
  onSort: (sort: ListParams["sort"]) => void;
  renderActions?: (customer: Customer) => ReactNode;
};

function CustomerTable({ customers, sort, onSort, renderActions }: Props) {
  function sortHeader(key: SortKey, text: string) {
    const direction = sort === key ? "ascending" : sort === `-${key}` ? "descending" : undefined;
    return (
      <th scope="col" aria-sort={direction} className="p-3">
        <button
          type="button"
          onClick={() => onSort(toggleSort(sort, key))}
          className="cursor-pointer font-semibold underline decoration-dotted underline-offset-4"
        >
          {text} <span aria-hidden>{direction && (direction === "ascending" ? "▲" : "▼")}</span>
        </button>
      </th>
    );
  }

  return (
    <div
      role="region"
      aria-label="Customer table"
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-line bg-white"
    >
      <table className="w-full min-w-[44rem] text-left">
        <thead className="border-b border-line bg-slate-100">
          <tr>
            {sortHeader("name", "Name")}
            <th scope="col" className="p-3">
              Plan
            </th>
            <th scope="col" className="p-3">
              Status
            </th>
            {sortHeader("createdAt", "Since")}
            {renderActions && (
              <th scope="col" className="p-3">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id} className="border-b border-line last:border-0">
              <th scope="row" className="p-3 font-normal">
                <span className="font-medium">{customer.name}</span>
                <br />
                <span className="text-sm text-ink-soft">{customer.email}</span>
              </th>
              <td className="p-3">{customer.plan}</td>
              <td className="p-3">
                <span
                  className={`rounded-full px-2 py-1 text-sm ${customer.status === "active" ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}
                >
                  {customer.status}
                </span>
              </td>
              <td className="p-3 whitespace-nowrap">{formatDate(customer.createdAt)}</td>
              {renderActions && <td className="p-3">{renderActions(customer)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CustomerTable;
