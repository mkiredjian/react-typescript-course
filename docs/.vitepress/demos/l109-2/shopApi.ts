import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { fetch } from "./server";

export type Product = { id: number; name: string; price: number };

export const shopApi = createApi({
  reducerPath: "shopApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
    fetchFn: fetch, // only for the demo: use the practice server
  }),
  tagTypes: ["Product"],
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({
      query: () => "/products",
      providesTags: ["Product"],
    }),
    createProduct: build.mutation<Product, Omit<Product, "id">>({
      query: (product) => ({ url: "/products", method: "POST", body: product }),
      invalidatesTags: ["Product"],
    }),
    deleteProduct: build.mutation<void, number>({
      query: (id) => ({ url: `/products/${id}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
  }),
});

export const { useGetProductsQuery, useCreateProductMutation, useDeleteProductMutation } =
  shopApi;
