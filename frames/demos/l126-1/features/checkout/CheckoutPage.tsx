import { useState } from "react";
import type { SubmitEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { ApiError } from "../../lib/http";
import { formatPrice } from "../../lib/money";
import Button from "../../ui/Button";
import TextField from "../../ui/TextField";
import { useCart } from "../cart/useCart";
import { useCartStore } from "../cart/cartStore";
import { useCreateOrder, validateCustomer } from "./order";
import type { Customer, CustomerErrors } from "./order";

function readCustomer(form: HTMLFormElement): Customer {
  const values = new FormData(form);
  const read = (name: keyof Customer) => String(values.get(name) ?? "").trim();
  return {
    name: read("name"),
    email: read("email"),
    street: read("street"),
    zip: read("zip"),
    city: read("city"),
  };
}

function CheckoutPage() {
  const navigate = useNavigate();
  const { lines, total, isEmpty, isPending } = useCart();
  const clearCart = useCartStore((state) => state.clear);
  const orderMutation = useCreateOrder();
  const [orderKey] = useState(() => crypto.randomUUID());
  const [localErrors, setLocalErrors] = useState<CustomerErrors>({});

  if (isEmpty && !orderMutation.isSuccess) return <Navigate to="/cart" replace />;
  if (isPending) return <p>Loading...</p>;

  const serverError = orderMutation.error;
  const errors: CustomerErrors = {
    ...(serverError instanceof ApiError && serverError.fieldErrors),
    ...localErrors,
  };

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const customer = readCustomer(form);
    const found = validateCustomer(customer);
    setLocalErrors(found);

    const firstError = Object.keys(found)[0];
    if (firstError) {
      form.querySelector<HTMLInputElement>(`[name="${firstError}"]`)?.focus();
      return;
    }

    orderMutation.mutate(
      {
        key: orderKey,
        customer,
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      },
      {
        onSuccess: (order) => {
          navigate("/order-done", { replace: true, state: { order } });
          clearCart();
        },
      },
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_16rem]">
      <title>Checkout | Home &amp; Desk</title>
      <form onSubmit={handleSubmit} noValidate>
        <h1 className="mb-4 text-2xl font-bold md:text-4xl">Checkout</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Name"
            name="name"
            autoComplete="name"
            error={errors.name}
            className="sm:col-span-2"
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            error={errors.email}
            className="sm:col-span-2"
          />
          <TextField
            label="Street and number"
            name="street"
            autoComplete="street-address"
            error={errors.street}
            className="sm:col-span-2"
          />
          <TextField
            label="Postal code"
            name="zip"
            autoComplete="postal-code"
            error={errors.zip}
          />
          <TextField
            label="City"
            name="city"
            autoComplete="address-level2"
            error={errors.city}
          />
        </div>
        {serverError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-800">
            {serverError instanceof ApiError
              ? serverError.message
              : "No connection. You can safely try again, we will not order twice."}
          </p>
        )}
        <Button type="submit" disabled={orderMutation.isPending} className="mt-6 w-full">
          {orderMutation.isPending ? "Sending your order..." : `Order for ${formatPrice(total)}`}
        </Button>
      </form>

      <aside aria-labelledby="summary-title">
        <h2 id="summary-title" className="mb-2 font-semibold">
          Your order
        </h2>
        <ul className="text-sm">
          {lines.map(({ product, quantity, sum }) => (
            <li key={product.id} className="flex justify-between gap-2 py-1">
              <span>
                {quantity} × {product.name}
              </span>
              <span>{formatPrice(sum)}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export default CheckoutPage;
