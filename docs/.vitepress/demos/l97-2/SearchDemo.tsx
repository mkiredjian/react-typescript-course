import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  keepPreviousData,
  useQuery,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { searchQuery } from "./queries";
import { useDebouncedValue } from "./useDebouncedValue";

const queryClient = new QueryClient();

function Search() {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim());

  const { data, isError, isFetching, isPlaceholderData } = useQuery({
    ...searchQuery(query),
    enabled: query !== "",
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>{" "}
      {isFetching && "Searching..."}
      {query === "" && <p>Write the name of a product, for example "desk".</p>}
      {isError && <p role="alert">The search doesn't work at the moment.</p>}
      {query !== "" && data && (
        <ul style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
          {data.map((product) => (
            <li key={product.id}>{product.name}</li>
          ))}
          {data.length === 0 && <li>Nothing found</li>}
        </ul>
      )}
    </>
  );
}

function SearchDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Search />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default SearchDemo;
