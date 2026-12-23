const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

/** All amounts in this app are whole cents. */
export function formatPrice(cents: number): string {
  return euro.format(cents / 100);
}
