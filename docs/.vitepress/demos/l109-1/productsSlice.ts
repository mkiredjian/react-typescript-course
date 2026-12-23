import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetch } from "./server"; // remove this line to use the real fetch

export type Product = { id: number; name: string; price: number };

type ProductsState =
  | { status: "idle" | "loading"; items: Product[] }
  | { status: "ready"; items: Product[] }
  | { status: "failed"; items: Product[]; message: string };

export const loadProducts = createAsyncThunk("products/load", async (_, { signal }) => {
  const response = await fetch("/api/products", { signal });
  if (!response.ok) throw new Error(`The server answered with ${response.status}`);
  return (await response.json()) as Product[];
});

const initialState = { status: "idle", items: [] } as ProductsState;

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProducts.pending, (state) => ({ status: "loading", items: state.items }))
      .addCase(loadProducts.fulfilled, (_, action) => ({
        status: "ready",
        items: action.payload,
      }))
      .addCase(loadProducts.rejected, (state, action) => ({
        status: "failed",
        items: state.items,
        message: action.error.message ?? "Something went wrong",
      }));
  },
});

export default productsSlice.reducer;
