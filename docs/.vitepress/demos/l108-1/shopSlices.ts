import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type Product = { id: number; name: string; price: number };

const initialProducts: Product[] = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 20 },
  { id: 3, name: "Desk", price: 300 },
];

export const productsSlice = createSlice({
  name: "products",
  initialState: initialProducts,
  reducers: {
    priceRaised(state, action: PayloadAction<{ id: number; amount: number }>) {
      const product = state.find((item) => item.id === action.payload.id);
      if (product) product.price += action.payload.amount;
    },
  },
});

type CartState = { quantities: Record<number, number> };
const initialCart: CartState = { quantities: {} };

export const cartSlice = createSlice({
  name: "cart",
  initialState: initialCart,
  reducers: {
    productAdded(state, action: PayloadAction<number>) {
      state.quantities[action.payload] = (state.quantities[action.payload] ?? 0) + 1;
    },
    productRemoved(state, action: PayloadAction<number>) {
      delete state.quantities[action.payload];
    },
  },
});

export const couponSlice = createSlice({
  name: "coupon",
  initialState: { percent: 0 },
  reducers: {
    couponEntered(state, action: PayloadAction<number>) {
      state.percent = action.payload;
    },
  },
});

export const { priceRaised } = productsSlice.actions;
export const { productAdded, productRemoved } = cartSlice.actions;
export const { couponEntered } = couponSlice.actions;
