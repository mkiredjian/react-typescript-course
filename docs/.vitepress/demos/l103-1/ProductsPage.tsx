import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router";
import { productsQuery } from "./products";
import { useDebouncedValue } from "./useDebouncedValue";

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const { data, isPending, isError, isPlaceholderData, refetch } = useQuery({
    ...productsQuery(useDebouncedValue(q, 300)),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <label>
        Search{" "}
        <input
          defaultValue={q}
          onChange={(event) => {
            const text = event.target.value;
            setSearchParams(text === "" ? {} : { q: text }, { replace: true });
          }}
        />
      </label>
      {isPending && <p>Loading...</p>}
      {isError && (
        <p role="alert">
          The products could not be loaded. <button onClick={() => refetch()}>Try again</button>
        </p>
      )}
      {data && (
        <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
          {data.map((product) => (
            <li key={product.id}>
              <Link to={`/products/${product.id}`}>{product.name}</Link>
            </li>
          ))}
          {data.length === 0 && <li>Nothing found</li>}
        </ul>
      )}
    </>
  );
}

export default ProductsPage;
