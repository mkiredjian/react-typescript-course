export type PaymentMethod = {
  label: string;
  /** Fee in cents */
  getFee: (amount: number) => number;
};

export const paymentMethods = {
  invoice: { label: "Invoice", getFee: () => 0 },
  card: { label: "Credit card", getFee: (amount) => Math.round(amount * 0.015) },
  cash: { label: "Cash on delivery", getFee: () => 490 },
} as const satisfies Record<string, PaymentMethod>;

export type PaymentId = keyof typeof paymentMethods;
export const paymentIds = Object.keys(paymentMethods) as PaymentId[];
