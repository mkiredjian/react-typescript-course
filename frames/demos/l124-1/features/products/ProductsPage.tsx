import { startTransition, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { cn } from "../../lib/cn";
import { useDebouncedValue } from "../../lib/useDebouncedValue";
import Button from "../../ui/Button";
import FilterPanel from "./FilterPanel";
import ProductCard from "./ProductCard";
import { useFilters } from "./filters";
import { productsQuery } from "./queries";

const gridStyle = "grid grid-cols-2 gap-4 lg:grid-cols-3";

function LoadingCards() {
  return (
    <div className={gridStyle}>
      <p className="sr-only">Loading the products</p>
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div key={item} className="h-64 rounded-2xl bg-stone-200 motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

function ProductsPage() {
  const { filters, changeFilters } = useFilters();
  const [formKey, setFormKey] = useState(0);
  const q = useDebouncedValue(filters.q);
  const { data, isPending, isPlaceholderData, refetch } = useQuery({
    ...productsQuery({ ...filters, q }),
    placeholderData: keepPreviousData,
  });

  function resetFilters() {
    changeFilters({ q: "", category: null, inStock: false, sort: "recommended" });
    startTransition(() => setFormKey(formKey + 1));
  }

  return (
    <>
      <title>Products | Home &amp; Desk</title>
      <h1 className="mb-4 text-2xl font-bold md:text-4xl">Our products</h1>
      <FilterPanel key={formKey} filters={filters} onChange={changeFilters} />

      <p role="status" className="my-4 text-ink-soft">
        {data && `${data.total} ${data.total === 1 ? "product" : "products"}`}
      </p>

      {isPending && <LoadingCards />}

      {!isPending && !data && (
        <div role="alert">
          <p className="mb-2">The products could not be loaded.</p>
          <Button onClick={() => refetch()}>Try again</Button>
        </div>
      )}

      {data?.total === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-500 p-8 text-center">
          <p className="mb-4">Nothing fits to your filters.</p>
          <Button variant="secondary" onClick={resetFilters}>
            Remove all filters
          </Button>
        </div>
      )}

      {data && data.total > 0 && (
        <>
          <ul className={cn(gridStyle, isPlaceholderData && "opacity-50")}>
            {data.items.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {data.pageCount > 1 && (
            <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="secondary"
                disabled={data.page === 1}
                onClick={() => changeFilters({ page: data.page - 1 })}
              >
                Previous
              </Button>
              Page {data.page} of {data.pageCount}
              <Button
                variant="secondary"
                disabled={data.page === data.pageCount}
                onClick={() => changeFilters({ page: data.page + 1 })}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  );
}

export default ProductsPage;
