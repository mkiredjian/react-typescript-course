export function getStatus(available: number): string {
  if (available === 0) return "Sold out";
  if (available <= 5) return "Only a few left";
  return "Available";
}
