import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";

const selectProducts = (state: RootState) => state.products;
const selectQuantities = (state: RootState) => state.cart.quantities;
const selectPercent = (state: RootState) => state.coupon.percent;

export const selectCartRows = createSelector(
  [selectProducts, selectQuantities],
  (products, quantities) =>
    products
      .filter((product) => quantities[product.id] !== undefined)
      .map((product) => ({
        ...product,
        quantity: quantities[product.id],
        sum: product.price * quantities[product.id],
      })),
);

export const selectTotals = createSelector([selectCartRows, selectPercent], (rows, percent) => {
  const subtotal = rows.reduce((total, row) => total + row.sum, 0);
  const discount = (subtotal * percent) / 100;
  return { subtotal, discount, total: subtotal - discount };
});

export const selectCount = createSelector([selectQuantities], (quantities) =>
  Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0),
);
