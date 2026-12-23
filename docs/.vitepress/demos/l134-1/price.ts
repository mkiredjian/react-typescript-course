export type Order = {
  ticketPrice: number; // in cents
  quantity: number;
  isStudent: boolean;
};

export function getTotal({ ticketPrice, quantity, isStudent }: Order): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new RangeError("The quantity must be a whole number from 1");
  }
  const discount = isStudent ? 20 : quantity >= 10 ? 10 : 0;
  return Math.round((ticketPrice * quantity * (100 - discount)) / 100);
}
