import { useMutation, useQueryClient } from "@tanstack/react-query";
import { request } from "../../lib/http";

export type Customer = {
  name: string;
  email: string;
  street: string;
  zip: string;
  city: string;
};

export type CustomerErrors = Partial<Record<keyof Customer, string>>;

export function validateCustomer(customer: Customer): CustomerErrors {
  const errors: CustomerErrors = {};
  if (customer.name === "") errors.name = "Please enter your name";
  if (!/^\S+@\S+\.\S+$/.test(customer.email)) {
    errors.email = "Please enter an email address like name@mail.com";
  }
  if (customer.street === "") errors.street = "Please enter your street";
  if (!/^[\dA-Z -]{3,10}$/i.test(customer.zip)) errors.zip = "Please check the postal code";
  if (customer.city === "") errors.city = "Please enter your city";
  return errors;
}

type OrderInput = {
  key: string;
  customer: Customer;
  items: { productId: number; quantity: number }[];
};

export type Order = { id: string; total: number };

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, ...body }: OrderInput) =>
      request<Order>("/api/orders", {
        method: "POST",
        body,
        headers: { "Idempotency-Key": key },
      }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
