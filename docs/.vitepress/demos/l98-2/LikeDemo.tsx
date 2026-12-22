import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import NetworkLog from "./NetworkLog";
import { request } from "./http";
import { productsQuery } from "./products";
import type { Product } from "./products";

const queryClient = new QueryClient();

function useLikeProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, liked }: { id: number; liked: boolean }) =>
      request<Product>(`/api/products/${id}`, { method: "PATCH", body: { liked } }),

    onMutate: async ({ id, liked }) => {
      await queryClient.cancelQueries({ queryKey: productsQuery.queryKey });
      const previous = queryClient.getQueryData(productsQuery.queryKey);
      queryClient.setQueryData(productsQuery.queryKey, (products) =>
        products?.map((item) => (item.id === id ? { ...item, liked } : item)),
      );
      return { previous };
    },

    onError: (_error, _variables, result) => {
      queryClient.setQueryData(productsQuery.queryKey, result?.previous);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: productsQuery.queryKey }),
  });
}

function Products() {
  const { data = [] } = useQuery(productsQuery);
  const likeMutation = useLikeProduct();

  return (
    <>
      <p>Liked: {data.filter((product) => product.liked).length}</p>
      {data.map((product) => (
        <button
          key={product.id}
          aria-pressed={product.liked}
          onClick={() => likeMutation.mutate({ id: product.id, liked: !product.liked })}
        >
          {product.liked ? "♥" : "♡"} {product.name}
        </button>
      ))}
      {likeMutation.isError && <p role="alert">{likeMutation.error.message}</p>}
    </>
  );
}

function LikeDemo() {
  return (
    <QueryClientProvider client={queryClient}>
      <Products />
      <NetworkLog />
    </QueryClientProvider>
  );
}

export default LikeDemo;
